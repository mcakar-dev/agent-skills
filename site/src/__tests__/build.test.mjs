import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { buildSite } from '../build.mjs';
import { ASSETS_SRC_DIR, REPO_ROOT } from '../lib/constants.mjs';
import { DOCS_NAV } from '../lib/docs-data.mjs';

describe('buildSite', () => {
  it('givenLiveRepository_whenBuildSite_thenWritesAllPagesSeoFilesSsotIconsAndZeroBrokenLinks', () => {
    const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-skills-site-'));

    try {
      const result = buildSite({
        repoRoot: REPO_ROOT,
        distDir: tmpOut,
        basePath: '/agent-skills'
      });

      const expectedPages =
        1 + // home
        1 + // skills index
        result.catalog.skills.length +
        1 + // docs index
        DOCS_NAV.length +
        1; // 404.html

      assert.equal(result.linkReport.brokenLinks.length, 0);
      assert.equal(result.linkReport.pageCount, expectedPages);

      const indexHtml = fs.readFileSync(path.join(tmpOut, 'index.html'), 'utf8');
      assert.match(indexHtml, /data-search-modal/);
      assert.match(indexHtml, /data-chain-visualizer/);
      assert.match(indexHtml, /data-install-builder/);
      assert.match(indexHtml, /data-builder-advanced/);
      assert.match(indexHtml, /Built by mcakar-dev/);
      assert.match(indexHtml, /rel="canonical" href="https:\/\/mcakar-dev\.github\.io\/agent-skills\/"/);
      assert.match(indexHtml, /property="og:title"/);
      assert.match(indexHtml, /property="og:description"/);
      assert.match(indexHtml, /property="og:image" content="https:\/\/mcakar-dev\.github\.io\/agent-skills\/assets\/og-card\.svg"/);
      assert.match(indexHtml, /name="twitter:card" content="summary_large_image"/);
      assert.match(indexHtml, /href="\/agent-skills\/skills\/java-code-generator\/"/);
      assert.match(indexHtml, /href="\/agent-skills\/docs\/getting-started\/"/);
      assert.doesNotMatch(indexHtml, />undefined</);
      assert.doesNotMatch(indexHtml, />NaN</);

      const logoSvg = fs.readFileSync(path.join(ASSETS_SRC_DIR, 'logo.svg'), 'utf8');
      const distFavicon = fs.readFileSync(path.join(tmpOut, 'assets', 'favicon.svg'), 'utf8');
      assert.equal(distFavicon, logoSvg);

      const notFoundHtml = fs.readFileSync(path.join(tmpOut, '404.html'), 'utf8');
      assert.match(notFoundHtml, /name="robots" content="noindex"/);

      assert.equal(fs.existsSync(path.join(tmpOut, '.nojekyll')), true);
      const sitemapXml = fs.readFileSync(path.join(tmpOut, 'sitemap.xml'), 'utf8');
      assert.doesNotMatch(sitemapXml, /404\.html/);
      assert.match(sitemapXml, /\/agent-skills\/skills\/java-code-generator\//);

      const robotsTxt = fs.readFileSync(path.join(tmpOut, 'robots.txt'), 'utf8');
      assert.match(robotsTxt, /Sitemap: https:\/\/mcakar-dev\.github\.io\/agent-skills\/sitemap\.xml/);

      assert.equal(fs.existsSync(path.join(tmpOut, 'skills', 'index.html')), true);
      assert.equal(fs.existsSync(path.join(tmpOut, 'docs', 'index.html')), true);

      for (const skill of result.catalog.skills) {
        const skillPath = path.join(tmpOut, 'skills', skill.name, 'index.html');
        assert.equal(fs.existsSync(skillPath), true, `missing ${skill.name}`);
        const html = fs.readFileSync(skillPath, 'utf8');
        assert.doesNotMatch(html, />undefined</);
      }

      for (const doc of DOCS_NAV) {
        const docPath = path.join(tmpOut, 'docs', doc.slug, 'index.html');
        assert.equal(fs.existsSync(docPath), true, `missing doc ${doc.slug}`);
      }

      const searchJson = JSON.parse(
        fs.readFileSync(path.join(tmpOut, 'data', 'search-index.json'), 'utf8')
      );
      const expectedSearchCount =
        result.catalog.skills.length +
        DOCS_NAV.length +
        result.catalog.sharedStandards.length +
        result.catalog.workflows.length;
      assert.equal(searchJson.length, expectedSearchCount);

      for (const asset of [
        'tokens.css',
        'global.css',
        'theme.js',
        'workbench.js',
        'search.js',
        'skills-filter.js',
        'command-builder.mjs',
        'favicon.svg',
        'og-card.svg'
      ]) {
        assert.equal(fs.existsSync(path.join(tmpOut, 'assets', asset)), true, `missing ${asset}`);
      }
    } finally {
      fs.rmSync(tmpOut, { recursive: true, force: true });
    }
  });
});
