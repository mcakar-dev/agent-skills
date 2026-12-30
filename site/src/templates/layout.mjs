import { renderInlineBrandMarkSvg } from '../lib/brand-icon.mjs';
import { GITHUB_REPO_URL, SITE_DESCRIPTION, SITE_ORIGIN, SITE_TITLE } from '../lib/constants.mjs';
import { escapeHtml } from '../lib/markdown.mjs';
import { normalizeBasePath, withBasePath } from '../lib/paths.mjs';
import { buildCanonicalUrl } from '../lib/seo.mjs';

export { normalizeBasePath, withBasePath };

const THEME_INIT_SCRIPT = `(function(){try{var k='agent-skills-theme';var s=localStorage.getItem(k);var t=s||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme='light';}})();`;

export function renderLayout({
  title = SITE_TITLE,
  description = SITE_DESCRIPTION,
  activeNav = 'overview',
  basePath = '',
  canonicalPath = '/',
  noIndex = false,
  stats,
  extraScripts = [],
  contentHtml
}) {
  const homeHref = withBasePath(basePath, '/');
  const skillsHref = withBasePath(basePath, '/skills/');
  const docsHref = withBasePath(basePath, '/docs/getting-started/');
  const searchUrl = withBasePath(basePath, '/data/search-index.json');
  const faviconHref = withBasePath(basePath, '/assets/favicon.svg');
  const tokensHref = withBasePath(basePath, '/assets/tokens.css');
  const stylesHref = withBasePath(basePath, '/assets/global.css');
  const themeScriptHref = withBasePath(basePath, '/assets/theme.js');
  const searchScriptHref = withBasePath(basePath, '/assets/search.js');
  const canonicalUrl = buildCanonicalUrl(SITE_ORIGIN, basePath, canonicalPath);
  const ogImageUrl = buildCanonicalUrl(SITE_ORIGIN, basePath, '/assets/og-card.svg');

  const extraScriptTags = extraScripts
    .map(
      (scriptPath) =>
        `  <script type="module" src="${escapeHtml(withBasePath(basePath, scriptPath))}"></script>`
    )
    .join('\n');

  const pageTitle =
    title === SITE_TITLE ? `${SITE_TITLE} — Reusable AI Agent Workflows` : `${title} | ${SITE_TITLE}`;
  const footerStats = stats
    ? `${stats.skillCount} skills · ${stats.ideCount} IDEs & CLIs · ${stats.sharedStandardCount} shared standards`
    : 'Agent Skills';

  const indexingMeta = noIndex
    ? '  <meta name="robots" content="noindex">'
    : `  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">\n  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">`;

  return `<!DOCTYPE html>
<html lang="en" data-theme="light" data-search-url="${escapeHtml(searchUrl)}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(description)}">
${indexingMeta}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${escapeHtml(SITE_TITLE)}">
  <meta property="og:title" content="${escapeHtml(pageTitle)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:image" content="${escapeHtml(ogImageUrl)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(pageTitle)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(ogImageUrl)}">
  <link rel="icon" type="image/svg+xml" href="${escapeHtml(faviconHref)}">
  <link rel="stylesheet" href="${escapeHtml(tokensHref)}">
  <link rel="stylesheet" href="${escapeHtml(stylesHref)}">
  <script>${THEME_INIT_SCRIPT}</script>
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to content</a>

  <header class="site-header">
    <div class="container site-header__inner">
      <a class="brand" href="${escapeHtml(homeHref)}">
        <span class="brand__mark" aria-hidden="true">${renderInlineBrandMarkSvg({ size: 26 })}</span>
        <span>${escapeHtml(SITE_TITLE)}</span>
      </a>

      <nav class="site-nav" id="primary-nav" data-nav-menu aria-label="Primary navigation">
        <a class="site-nav__link${activeNav === 'overview' ? ' is-active' : ''}" href="${escapeHtml(homeHref)}">Overview</a>
        <a class="site-nav__link${activeNav === 'skills' ? ' is-active' : ''}" href="${escapeHtml(skillsHref)}">Skills</a>
        <a class="site-nav__link${activeNav === 'docs' ? ' is-active' : ''}" href="${escapeHtml(docsHref)}">Docs</a>
        <a class="site-nav__link" href="${escapeHtml(GITHUB_REPO_URL)}" target="_blank" rel="noopener noreferrer">GitHub</a>
      </nav>

      <div class="header-actions">
        <button type="button" class="search-trigger" data-search-open aria-label="Search documentation and skills">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7"></circle>
            <path d="M21 21l-4.3-4.3"></path>
          </svg>
          <span>Search</span>
          <kbd>⌘K</kbd>
        </button>

        <button type="button" class="icon-btn" data-theme-toggle aria-pressed="false" aria-label="Switch to dark theme">
          <span class="theme-toggle__icon-light" aria-hidden="true">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
            </svg>
          </span>
          <span class="theme-toggle__icon-dark" aria-hidden="true">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="5"></circle>
              <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"></path>
            </svg>
          </span>
        </button>

        <button type="button" class="icon-btn nav-toggle" data-nav-toggle aria-controls="primary-nav" aria-expanded="false" aria-label="Toggle navigation menu">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M3 6h18M3 12h18M3 18h18"></path>
          </svg>
        </button>
      </div>
    </div>
  </header>

  <main id="main-content">
    ${contentHtml}
  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="site-footer__inner">
        <div>${escapeHtml(footerStats)}</div>
        <div class="site-footer__links">
          <a href="${escapeHtml(skillsHref)}">Skills</a>
          <a href="${escapeHtml(docsHref)}">Docs</a>
          <a href="${escapeHtml(GITHUB_REPO_URL)}" target="_blank" rel="noopener noreferrer">GitHub</a>
          <a href="${escapeHtml(GITHUB_REPO_URL)}/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">MIT License</a>
        </div>
      </div>
      <p class="site-footer__note">MIT License · Community collection by mcakar-dev following the open Agent Skills specification. Product names belong to their respective owners.</p>
    </div>
  </footer>

  <div class="search-backdrop" data-search-modal hidden>
    <div class="search-modal" role="dialog" aria-modal="true" aria-label="Search skills and docs">
      <div class="search-modal__bar">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7"></circle>
          <path d="M21 21l-4.3-4.3"></path>
        </svg>
        <input class="search-input" type="search" data-search-input placeholder="Search skills, chains, docs, or standards..." autocomplete="off">
      </div>
      <div class="search-results" data-search-results></div>
      <div class="search-footer">
        <span>↑↓ Navigate · Enter Open</span>
        <span>Esc Close</span>
      </div>
    </div>
  </div>

  <script type="module" src="${escapeHtml(themeScriptHref)}"></script>
  <script type="module" src="${escapeHtml(searchScriptHref)}"></script>
${extraScriptTags}
</body>
</html>
`;
}
