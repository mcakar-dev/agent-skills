import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildCanonicalUrl, buildRobotsTxt, buildSitemapXml } from '../seo.mjs';

describe('seo helpers', () => {
  it('givenOriginBasePathAndPagePath_whenBuildCanonicalUrl_thenJoinsWithoutDuplicateSlashes', () => {
    assert.equal(
      buildCanonicalUrl('https://mcakar-dev.github.io/', '/agent-skills', '/skills/demo/'),
      'https://mcakar-dev.github.io/agent-skills/skills/demo/'
    );
    assert.equal(
      buildCanonicalUrl('https://example.com', '', '/'),
      'https://example.com/'
    );
  });

  it('givenDuplicatePagePaths_whenBuildSitemapXml_thenOutputsSortedUniqueLocEntries', () => {
    const xml = buildSitemapXml(
      ['/skills/', '/', '/skills/', '/docs/ides/'],
      'https://mcakar-dev.github.io',
      '/agent-skills'
    );

    assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
    assert.equal((xml.match(/<loc>/g) || []).length, 3);
    assert.ok(xml.indexOf('/agent-skills/</loc>') < xml.indexOf('/agent-skills/docs/ides/</loc>'));
    assert.ok(xml.indexOf('/agent-skills/docs/ides/</loc>') < xml.indexOf('/agent-skills/skills/</loc>'));
  });

  it('givenOriginAndBasePath_whenBuildRobotsTxt_thenReferencesSitemapUrl', () => {
    const robots = buildRobotsTxt('https://mcakar-dev.github.io', '/agent-skills');

    assert.equal(
      robots,
      'User-agent: *\nAllow: /\n\nSitemap: https://mcakar-dev.github.io/agent-skills/sitemap.xml\n'
    );
  });
});
