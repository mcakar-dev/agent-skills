import { buildInstallCommand } from './command-builder.mjs';

const COPY_FEEDBACK_MS = 1600;

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function joinBasePath(basePath, relativePath) {
  const base = String(basePath || '').replace(/\/+$/, '');
  const rel = String(relativePath || '').replace(/^\/+/, '');
  return `${base}/${rel}`;
}

async function copyToClipboard(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

function flashLabel(button, label) {
  const original = button.dataset.originalLabel || button.textContent;
  button.dataset.originalLabel = original;
  button.textContent = label;
  window.setTimeout(() => {
    button.textContent = original;
  }, COPY_FEEDBACK_MS);
}

function loadWorkbenchData() {
  const el = document.getElementById('workbench-data');
  if (!el) return null;
  try {
    return JSON.parse(el.textContent || '{}');
  } catch {
    return null;
  }
}

function initHeroQuickBar() {
  const tabs = document.querySelectorAll('[data-quick-ide]');
  const codeEl = document.querySelector('[data-quick-code]');
  const copyBtn = document.querySelector('[data-quick-copy]');
  if (!tabs.length || !codeEl) return;

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const ide = tab.dataset.quickIde;
      tabs.forEach((item) => {
        const active = item === tab;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-selected', String(active));
      });
      const commands = {
        all: './scripts/install-skills.sh --full-install --link',
        'all-force': './scripts/install-skills.sh --full-install --force'
      };
      codeEl.textContent = commands[ide] || `./scripts/install-skills.sh --ide ${ide}`;
    });
  });

  copyBtn?.addEventListener('click', async () => {
    try {
      await copyToClipboard(codeEl.textContent || '');
      flashLabel(copyBtn, 'Copied');
    } catch {
      flashLabel(copyBtn, 'Failed');
    }
  });
}

function initChainVisualizer(data, onLoadChain) {
  const root = document.querySelector('[data-chain-visualizer]');
  if (!root || !Array.isArray(data.workflows) || data.workflows.length === 0) return;

  const tabs = root.querySelectorAll('[data-chain-tab]');
  const summaryEl = root.querySelector('[data-chain-summary]');
  const listEl = root.querySelector('[data-chain-rows]');
  const loadBtn = root.querySelector('[data-load-chain]');

  let activeWorkflowId = data.workflows[0].id;

  function currentWorkflow() {
    return data.workflows.find((wf) => wf.id === activeWorkflowId) || data.workflows[0];
  }

  function render() {
    const workflow = currentWorkflow();

    tabs.forEach((tab) => {
      const isActive = tab.dataset.chainTab === workflow.id;
      tab.classList.toggle('is-active', isActive);
      tab.setAttribute('aria-selected', String(isActive));
    });

    if (summaryEl) {
      summaryEl.textContent = workflow.summary;
    }

    if (listEl) {
      listEl.innerHTML = workflow.steps
        .map((step, index) => {
          const url = joinBasePath(data.basePath, `/skills/${step.skill}/`);
          const stage = step.stage || `Step ${index + 1}`;
          return `<a class="chain-row" href="${escapeHtml(url)}">
            <span class="chain-row__num">${String(index + 1).padStart(2, '0')}</span>
            <span class="chain-row__stage">${escapeHtml(stage)}</span>
            <code class="chain-row__skill">${escapeHtml(step.skill)}</code>
            <span class="chain-row__out">${escapeHtml(step.outcome || step.produces)}</span>
            <span class="chain-row__arrow" aria-hidden="true">→</span>
          </a>`;
        })
        .join('');
    }
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activeWorkflowId = tab.dataset.chainTab;
      render();
    });
  });

  loadBtn?.addEventListener('click', () => {
    const workflow = currentWorkflow();
    onLoadChain([...new Set(workflow.steps.map((step) => step.skill))]);
  });

  render();
}

function initInstallBuilder(data) {
  const root = document.querySelector('[data-install-builder]');
  if (!root) return { loadSkills: () => {} };

  const allSkillNames = data.skills.map((skill) => skill.name);
  const categorySkillsMap = new Map(data.categories.map((cat) => [cat.id, cat.skills]));

  const defaultState = () => ({
    action: 'install',
    ide: data.ides[0]?.id || 'antigravity',
    scope: 'global',
    selectedSkills: new Set(allSkillNames),
    flags: { link: false, force: false, dryRun: false },
    includeClone: false
  });

  let state = defaultState();

  const advancedEl = root.querySelector('[data-builder-advanced]');
  const ideBtns = root.querySelectorAll('[data-builder-ide]');
  const scopeBtns = root.querySelectorAll('[data-builder-scope]');
  const modeBtns = root.querySelectorAll('[data-builder-mode]');
  const actionBtns = root.querySelectorAll('[data-builder-action]');
  const flagInputs = root.querySelectorAll('[data-builder-flag]');
  const cloneInput = root.querySelector('[data-builder-clone]');
  const skillInputs = root.querySelectorAll('[data-builder-skill]');
  const presetBtns = root.querySelectorAll('[data-builder-preset]');
  const ideGroup = root.querySelector('[data-group-ide]');
  const scopeGroup = root.querySelector('[data-group-scope]');
  const modeGroup = root.querySelector('[data-group-mode]');
  const skillsGroup = root.querySelector('[data-group-skills]');
  const commandEl = root.querySelector('[data-builder-command]');
  const targetEl = root.querySelector('[data-builder-target]');
  const countEl = root.querySelector('[data-builder-count]');
  const summaryEl = root.querySelector('[data-builder-summary]');
  const copyBtn = root.querySelector('[data-builder-copy]');
  const resetBtn = root.querySelector('[data-builder-reset]');

  function render() {
    const isIdeDisabled = state.action === 'full-install' || state.action === 'interactive';
    const isScopeDisabled = state.action === 'interactive';
    const isSkillsDisabled = state.action === 'status' || state.action === 'interactive';
    const isInstallFlagDisabled = state.action !== 'install' && state.action !== 'full-install';
    const isDryRunDisabled = state.action === 'status' || state.action === 'interactive';

    ideGroup?.classList.toggle('is-dimmed', isIdeDisabled);
    scopeGroup?.classList.toggle('is-dimmed', isScopeDisabled);
    modeGroup?.classList.toggle('is-dimmed', isInstallFlagDisabled);
    skillsGroup?.classList.toggle('is-dimmed', isSkillsDisabled);

    ideBtns.forEach((btn) => {
      const active = btn.dataset.builderIde === state.ide;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    scopeBtns.forEach((btn) => {
      const active = btn.dataset.builderScope === state.scope;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    modeBtns.forEach((btn) => {
      const active = (btn.dataset.builderMode === 'link') === state.flags.link;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    actionBtns.forEach((btn) => {
      const active = btn.dataset.builderAction === state.action;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    flagInputs.forEach((input) => {
      const flag = input.dataset.builderFlag;
      input.checked = Boolean(state.flags[flag]);
      const disabled = flag === 'dryRun' ? isDryRunDisabled : isInstallFlagDisabled;
      input.disabled = disabled;
      input.closest('.flag-check')?.classList.toggle('is-disabled', disabled);
    });

    if (cloneInput) cloneInput.checked = state.includeClone;

    skillInputs.forEach((input) => {
      input.checked = state.selectedSkills.has(input.dataset.builderSkill);
    });

    const result = buildInstallCommand({
      action: state.action,
      ide: state.ide,
      scope: state.scope,
      selectedSkills: [...state.selectedSkills],
      allSkillCount: allSkillNames.length,
      flags: state.flags,
      includeClone: state.includeClone,
      ides: data.ides
    });

    commandEl.dataset.rawCommand = result.fullCommand;
    commandEl.innerHTML = result.fullCommand
      .split('\n')
      .map((line) => `<span class="cmd-line">${escapeHtml(line)}</span>`)
      .join('');
    targetEl.textContent = result.targetPath;
    countEl.textContent = result.isAllSkills
      ? `All ${allSkillNames.length} skills`
      : `${result.selectedCount} / ${allSkillNames.length} skills`;
    summaryEl.textContent = result.summaryPoints.slice(0, 2).join(' · ');
  }

  ideBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.ide = btn.dataset.builderIde;
      render();
    });
  });

  scopeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.scope = btn.dataset.builderScope;
      render();
    });
  });

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.flags.link = btn.dataset.builderMode === 'link';
      render();
    });
  });

  actionBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.action = btn.dataset.builderAction;
      render();
    });
  });

  flagInputs.forEach((input) => {
    input.addEventListener('change', () => {
      state.flags[input.dataset.builderFlag] = input.checked;
      render();
    });
  });

  cloneInput?.addEventListener('change', () => {
    state.includeClone = cloneInput.checked;
    render();
  });

  skillInputs.forEach((input) => {
    input.addEventListener('change', () => {
      const name = input.dataset.builderSkill;
      if (input.checked) state.selectedSkills.add(name);
      else state.selectedSkills.delete(name);
      render();
    });
  });

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = btn.dataset.builderPreset;
      if (preset === 'all') state.selectedSkills = new Set(allSkillNames);
      else if (preset === 'clear') state.selectedSkills = new Set();
      else state.selectedSkills = new Set(categorySkillsMap.get(preset) || []);
      render();
    });
  });

  resetBtn?.addEventListener('click', () => {
    state = defaultState();
    render();
  });

  copyBtn?.addEventListener('click', async () => {
    const labelEl = copyBtn.querySelector('[data-copy-label]') || copyBtn;
    const rawCommand = commandEl.dataset.rawCommand || commandEl.textContent || '';
    try {
      await copyToClipboard(rawCommand);
      flashLabel(labelEl, 'Copied');
    } catch {
      flashLabel(labelEl, 'Failed');
    }
  });

  render();

  return {
    loadSkills(skills) {
      state.action = 'install';
      state.selectedSkills = new Set(skills);
      if (advancedEl) advancedEl.open = true;
      render();
      root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };
}

function initWorkbench() {
  initHeroQuickBar();
  const data = loadWorkbenchData();
  if (!data) return;
  const builder = initInstallBuilder(data);
  initChainVisualizer(data, (skills) => builder.loadSkills(skills));
}

initWorkbench();
