const THEME_STORAGE_KEY = 'agent-skills-theme';
const COPY_FEEDBACK_MS = 1800;

function readStoredTheme() {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredTheme(theme) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}

function applyTheme(theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;

  const toggle = document.querySelector('[data-theme-toggle]');
  if (toggle) {
    const isDark = theme === 'dark';
    toggle.setAttribute('aria-pressed', String(isDark));
    toggle.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
  }
}

function initThemeToggle() {
  const currentTheme = document.documentElement.dataset.theme || readStoredTheme() || 'light';
  applyTheme(currentTheme);

  const toggle = document.querySelector('[data-theme-toggle]');
  if (!toggle) {
    return;
  }

  toggle.addEventListener('click', () => {
    const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
    writeStoredTheme(nextTheme);
  });
}

function initMobileNav() {
  const toggle = document.querySelector('[data-nav-toggle]');
  const menu = document.querySelector('[data-nav-menu]');
  if (!toggle || !menu) {
    return;
  }

  toggle.addEventListener('click', () => {
    const isOpen = menu.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });
}

async function copyText(text) {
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

function initCodeCopy() {
  document.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-copy-code]');
    if (!button) {
      return;
    }

    const block = button.closest('.code-block');
    const codeElement = block ? block.querySelector('pre code') : null;
    if (!codeElement) {
      return;
    }

    try {
      await copyText(codeElement.textContent || '');
      const originalText = button.textContent;
      button.textContent = 'Copied';
      window.setTimeout(() => {
        button.textContent = originalText;
      }, COPY_FEEDBACK_MS);
    } catch {
      button.textContent = 'Failed';
    }
  });
}

initThemeToggle();
initMobileNav();
initCodeCopy();
