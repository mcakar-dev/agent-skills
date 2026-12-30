export const INSTALLER_SCRIPT = './scripts/install-skills.sh';

export const CLONE_COMMANDS = Object.freeze([
  'git clone https://github.com/mcakar-dev/agent-skills.git',
  'cd agent-skills'
]);

const DEFAULT_ACTION = 'install';
const DEFAULT_SCOPE = 'global';
const SKILLS_SUPPORTED_ACTIONS = new Set(['install', 'full-install', 'remove']);
const SCOPE_SUPPORTED_ACTIONS = new Set(['install', 'full-install', 'remove', 'status']);
const DRY_RUN_SUPPORTED_ACTIONS = new Set(['install', 'full-install', 'remove']);
const INSTALL_FLAG_ACTIONS = new Set(['install', 'full-install']);

function normalizeSkillsList(selectedSkills) {
  if (!Array.isArray(selectedSkills)) {
    return [];
  }
  const unique = new Set(
    selectedSkills.map((item) => String(item).trim()).filter(Boolean)
  );
  return [...unique].sort((a, b) => a.localeCompare(b));
}

function findIde(ides, ideId) {
  if (!Array.isArray(ides) || !ideId) {
    return null;
  }
  return ides.find((item) => item.id === ideId) ?? null;
}

function resolveTargetPath({ action, ide, scope, ides }) {
  const ideCount = Array.isArray(ides) ? ides.length : 0;

  if (action === 'interactive') {
    return 'Guided 5-action wizard';
  }

  if (action === 'full-install') {
    return `All ${ideCount} IDE directories (deduplicated)`;
  }

  if (action === 'status' && !ide) {
    return `All ${ideCount} IDE directories`;
  }

  const matchedIde = findIde(ides, ide);
  if (!matchedIde) {
    return scope === 'project' ? './<ide-skills-dir>' : '~/<ide-skills-dir>';
  }

  return scope === 'project' ? matchedIde.projectPath : matchedIde.globalPath;
}

function buildSummaryPoints({
  action,
  ide,
  scope,
  normalizedSkills,
  isAllSkills,
  allSkillCount,
  flags,
  targetPath
}) {
  const points = [];

  if (action === 'interactive') {
    points.push('Launches the guided 5-action wizard (Install, Remove, Full Install, List, Status).');
    points.push('Supports step-by-step back navigation with "b".');
    return points;
  }

  const actionLabels = {
    install: flags.link ? 'Symlinks skills into target IDE directory' : 'Copies skills into target IDE directory',
    'full-install': flags.link
      ? 'Symlinks skills across all supported IDE targets'
      : 'Copies skills across all supported IDE targets',
    remove: 'Removes managed skills listed in .agent-skills-manifest',
    status: 'Checks installation status without modifying files'
  };

  points.push(actionLabels[action] ?? actionLabels.install);
  points.push(`Target: ${targetPath} (${scope} scope)`);

  if (SKILLS_SUPPORTED_ACTIONS.has(action)) {
    if (isAllSkills) {
      points.push(`Scope of skills: all ${allSkillCount} managed skills`);
    } else if (normalizedSkills.length === 0) {
      points.push('No specific subset selected — defaults to all managed skills');
    } else {
      points.push(`Selected subset: ${normalizedSkills.length} of ${allSkillCount} skills`);
    }
  }

  if (action === 'remove') {
    points.push('Preserves third-party skills not tracked in .agent-skills-manifest.');
  }

  if (INSTALL_FLAG_ACTIONS.has(action) && flags.force) {
    points.push('Overwrites existing managed skill directories (--force).');
  } else if (INSTALL_FLAG_ACTIONS.has(action)) {
    points.push('Skips already-installed skills incrementally (add --force to overwrite).');
  }

  if (DRY_RUN_SUPPORTED_ACTIONS.has(action) && flags.dryRun) {
    points.push('Dry-run preview only — no filesystem changes will be made.');
  }

  if (action === 'status') {
    points.push(ide ? `Filtered to IDE "${ide}".` : 'Inspects every supported IDE directory.');
  }

  return points;
}

export function buildInstallCommand(input = {}) {
  const action = input.action || DEFAULT_ACTION;
  const scope = input.scope === 'project' ? 'project' : DEFAULT_SCOPE;
  const ides = Array.isArray(input.ides) ? input.ides : [];
  const flags = {
    link: Boolean(input.flags?.link),
    force: Boolean(input.flags?.force),
    dryRun: Boolean(input.flags?.dryRun)
  };
  const ide = typeof input.ide === 'string' ? input.ide.trim() : '';
  const includeClone = Boolean(input.includeClone);
  const allSkillCount = Number.isFinite(input.allSkillCount) ? input.allSkillCount : 0;
  const normalizedSkills = normalizeSkillsList(input.selectedSkills);
  const isPartialSubset =
    normalizedSkills.length > 0 && allSkillCount > 0 && normalizedSkills.length < allSkillCount;
  const isAllSkills =
    normalizedSkills.length === 0 || (allSkillCount > 0 && normalizedSkills.length >= allSkillCount);

  const parts = [INSTALLER_SCRIPT];

  if (action === 'full-install') {
    parts.push('--full-install');
  } else if (action === 'remove') {
    parts.push('--remove');
    if (ide) {
      parts.push('--ide', ide);
    }
  } else if (action === 'status') {
    parts.push('--status');
    if (ide) {
      parts.push('--ide', ide);
    }
  } else if (action === 'install') {
    if (ide) {
      parts.push('--ide', ide);
    }
  }

  if (SCOPE_SUPPORTED_ACTIONS.has(action) && scope === 'project') {
    parts.push('--scope', 'project');
  }

  if (SKILLS_SUPPORTED_ACTIONS.has(action) && isPartialSubset) {
    parts.push('--skills', normalizedSkills.join(','));
  }

  if (INSTALL_FLAG_ACTIONS.has(action)) {
    if (flags.link) {
      parts.push('--link');
    }
    if (flags.force) {
      parts.push('--force');
    }
  }

  if (DRY_RUN_SUPPORTED_ACTIONS.has(action) && flags.dryRun) {
    parts.push('--dry-run');
  }

  const command = parts.join(' ');
  const fullCommand = includeClone ? [...CLONE_COMMANDS, command].join('\n') : command;
  const targetPath = resolveTargetPath({ action, ide, scope, ides });
  const selectedCount = isPartialSubset ? normalizedSkills.length : allSkillCount;
  const summaryPoints = buildSummaryPoints({
    action,
    ide,
    scope,
    normalizedSkills,
    isAllSkills,
    allSkillCount,
    flags,
    targetPath
  });

  return {
    command,
    fullCommand,
    targetPath,
    selectedCount,
    isAllSkills,
    summaryPoints
  };
}
