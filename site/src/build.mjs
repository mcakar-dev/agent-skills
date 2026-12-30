import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { renderBrandIconSvg, renderOgCardSvg } from './lib/brand-icon.mjs';
import { buildCatalog } from './lib/catalog.mjs';
import {
  ASSETS_SRC_DIR,
  DEFAULT_BASE_PATH,
  DIST_DIR,
  REPO_ROOT,
  SITE_ORIGIN,
  SITE_ROOT
} from './lib/constants.mjs';
import { DOCS_NAV } from './lib/docs-data.mjs';
import { normalizeBasePath } from './lib/paths.mjs';
import { buildSearchIndex } from './lib/search-index.mjs';
import { buildRobotsTxt, buildSitemapXml } from './lib/seo.mjs';
import { verifyInternalLinks } from './lib/verify-links.mjs';
import { renderDocsPage } from './templates/docs-pages.mjs';
import { renderHome } from './templates/home.mjs';
import { renderLayout } from './templates/layout.mjs';
import { renderNotFound } from './templates/not-found.mjs';
import { renderSkillDetail } from './templates/skill-detail.mjs';
import { renderSkillsIndex } from './templates/skills-index.mjs';

const STATIC_ASSET_FILES = [
  'tokens.css',
  'global.css',
  'theme.js',
  'workbench.js',
  'search.js',
  'skills-filter.js'
];
const SHARED_BROWSER_MODULES = ['command-builder.mjs'];
const WATCH_DEBOUNCE_MS = 180;

function serializeCompactCatalog(catalog) {
  return {
    stats: catalog.stats,
    categories: catalog.categories.map((category) => ({
      id: category.id,
      label: category.label,
      shortLabel: category.shortLabel,
      accent: category.accent,
      description: category.description,
      skills: category.skills.map((skill) => skill.name)
    })),
    skills: catalog.skills.map((skill) => ({
      name: skill.name,
      title: skill.title,
      description: skill.description,
      compatibility: skill.compatibility,
      metadata: skill.metadata,
      category: skill.category,
      categoryLabel: skill.categoryLabel,
      whenToUse: skill.whenToUse,
      phases: skill.phases,
      lineCount: skill.lineCount,
      supportFiles: skill.supportFiles,
      sharedStandards: skill.sharedStandards
    })),
    sharedStandards: catalog.sharedStandards.map((standard) => ({
      id: standard.id,
      filename: standard.filename,
      title: standard.title,
      lineCount: standard.lineCount,
      usedBySkills: standard.usedBySkills
    })),
    ides: catalog.ides.map((ide) => ({
      id: ide.id,
      displayName: ide.displayName,
      aliases: ide.aliases,
      globalPath: ide.globalPath,
      projectPath: ide.projectPath
    })),
    workflows: catalog.workflows
  };
}

function writePage(distDir, relativeOutputPath, html) {
  const fullPath = path.join(distDir, relativeOutputPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, html, 'utf8');
}

function copyStaticAssets(assetsSrcDir, distDir) {
  const targetDir = path.join(distDir, 'assets');
  const libSrcDir = path.join(path.dirname(assetsSrcDir), 'lib');
  fs.mkdirSync(targetDir, { recursive: true });

  for (const filename of STATIC_ASSET_FILES) {
    fs.copyFileSync(path.join(assetsSrcDir, filename), path.join(targetDir, filename));
  }

  for (const moduleFile of SHARED_BROWSER_MODULES) {
    fs.copyFileSync(path.join(libSrcDir, moduleFile), path.join(targetDir, moduleFile));
  }
}

export function buildSite(options = {}) {
  const startedAt = performance.now();
  const repoRoot = options.repoRoot ?? REPO_ROOT;
  const distDir = options.distDir ?? DIST_DIR;
  const assetsSrcDir = options.assetsSrcDir ?? ASSETS_SRC_DIR;
  const basePath = normalizeBasePath(options.basePath ?? DEFAULT_BASE_PATH);
  const siteOrigin = options.siteOrigin ?? SITE_ORIGIN;

  const catalog = buildCatalog({ repoRoot });
  const sitemapPaths = [];

  fs.rmSync(distDir, { recursive: true, force: true });
  fs.mkdirSync(distDir, { recursive: true });
  fs.mkdirSync(path.join(distDir, 'data'), { recursive: true });

  copyStaticAssets(assetsSrcDir, distDir);

  const homeHtml = renderLayout({
    activeNav: 'overview',
    basePath,
    canonicalPath: '/',
    stats: catalog.stats,
    extraScripts: ['/assets/workbench.js'],
    contentHtml: renderHome({ catalog, basePath })
  });
  writePage(distDir, 'index.html', homeHtml);
  sitemapPaths.push('/');

  const skillsIndexHtml = renderLayout({
    title: 'Skills Catalog',
    description: `Browse all ${catalog.stats.skillCount} validated agent skills.`,
    activeNav: 'skills',
    basePath,
    canonicalPath: '/skills/',
    stats: catalog.stats,
    extraScripts: ['/assets/skills-filter.js'],
    contentHtml: renderSkillsIndex({ catalog, basePath })
  });
  writePage(distDir, 'skills/index.html', skillsIndexHtml);
  sitemapPaths.push('/skills/');

  for (const skill of catalog.skills) {
    const pagePath = `/skills/${skill.name}/`;
    const detailHtml = renderLayout({
      title: skill.name,
      description: skill.description,
      activeNav: 'skills',
      basePath,
      canonicalPath: pagePath,
      stats: catalog.stats,
      contentHtml: renderSkillDetail({ skill, catalog, basePath })
    });
    writePage(distDir, `skills/${skill.name}/index.html`, detailHtml);
    sitemapPaths.push(pagePath);
  }

  for (const doc of DOCS_NAV) {
    const pagePath = `/docs/${doc.slug}/`;
    const docHtml = renderLayout({
      title: doc.title,
      description: doc.summary,
      activeNav: 'docs',
      basePath,
      canonicalPath: pagePath,
      stats: catalog.stats,
      contentHtml: renderDocsPage(doc.slug, { catalog, basePath })
    });
    writePage(distDir, `docs/${doc.slug}/index.html`, docHtml);
    sitemapPaths.push(pagePath);
    if (doc.slug === 'getting-started') {
      writePage(distDir, 'docs/index.html', docHtml);
    }
  }

  const notFoundHtml = renderLayout({
    title: 'Page Not Found',
    description: 'The requested documentation page could not be found.',
    activeNav: '',
    basePath,
    noIndex: true,
    stats: catalog.stats,
    contentHtml: renderNotFound({ basePath })
  });
  writePage(distDir, '404.html', notFoundHtml);

  fs.writeFileSync(path.join(distDir, '.nojekyll'), '', 'utf8');
  fs.writeFileSync(
    path.join(distDir, 'assets', 'favicon.svg'),
    renderBrandIconSvg(),
    'utf8'
  );
  fs.writeFileSync(
    path.join(distDir, 'assets', 'og-card.svg'),
    renderOgCardSvg({ stats: catalog.stats }),
    'utf8'
  );
  fs.writeFileSync(
    path.join(distDir, 'sitemap.xml'),
    buildSitemapXml(sitemapPaths, siteOrigin, basePath),
    'utf8'
  );
  fs.writeFileSync(
    path.join(distDir, 'robots.txt'),
    buildRobotsTxt(siteOrigin, basePath),
    'utf8'
  );

  const searchIndex = buildSearchIndex(catalog, basePath);
  fs.writeFileSync(
    path.join(distDir, 'data', 'catalog.json'),
    `${JSON.stringify(serializeCompactCatalog(catalog), null, 2)}\n`,
    'utf8'
  );
  fs.writeFileSync(
    path.join(distDir, 'data', 'search-index.json'),
    `${JSON.stringify(searchIndex)}\n`,
    'utf8'
  );

  const linkReport = verifyInternalLinks(distDir, basePath, { throwOnError: true });
  const elapsedMs = Math.round(performance.now() - startedAt);
  return { catalog, distDir, basePath, elapsedMs, linkReport, searchIndex };
}

function parseCliArgs(argv) {
  const options = {
    basePath: process.env.SITE_BASE_PATH ?? DEFAULT_BASE_PATH,
    distDir: DIST_DIR,
    watch: false
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--watch') {
      options.watch = true;
    } else if (arg === '--base-path' && argv[index + 1]) {
      options.basePath = argv[index + 1];
      index += 1;
    } else if (arg === '--out-dir' && argv[index + 1]) {
      options.distDir = path.resolve(argv[index + 1]);
      index += 1;
    }
  }

  return options;
}

function logBuildSummary(result) {
  const { stats } = result.catalog;
  const { pageCount, checkedCount } = result.linkReport;
  const displayBase = result.basePath || '/';
  process.stdout.write(
    `Built ${pageCount} pages in ${result.elapsedMs}ms (${stats.skillCount} skills, ${stats.workflowCount} chains, ${stats.ideCount} IDEs, ${checkedCount} internal links verified, base="${displayBase}") -> ${result.distDir}\n`
  );
}

function startWatchMode(options) {
  const watchTargets = [
    path.join(SITE_ROOT, 'src'),
    path.join(REPO_ROOT, 'skills'),
    path.join(REPO_ROOT, 'shared'),
    path.join(REPO_ROOT, 'scripts', 'lib', 'config.sh'),
    path.join(REPO_ROOT, 'CONTRIBUTING.md')
  ];

  let timer = null;
  const scheduleRebuild = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        logBuildSummary(buildSite(options));
      } catch (error) {
        process.stderr.write(`Rebuild failed: ${error.message}\n`);
      }
    }, WATCH_DEBOUNCE_MS);
  };

  for (const target of watchTargets) {
    if (!fs.existsSync(target)) continue;
    const isDirectory = fs.statSync(target).isDirectory();
    fs.watch(target, { recursive: isDirectory }, scheduleRebuild);
  }

  process.stdout.write('Watching site/src, skills, shared, config.sh, and CONTRIBUTING.md...\n');
}

const isDirectExecution =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectExecution) {
  const cliOptions = parseCliArgs(process.argv.slice(2));
  const result = buildSite(cliOptions);
  logBuildSummary(result);

  if (cliOptions.watch) {
    startWatchMode(cliOptions);
  }
}
