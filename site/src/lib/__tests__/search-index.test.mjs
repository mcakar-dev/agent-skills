import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildCatalog } from '../catalog.mjs';
import { REPO_ROOT } from '../constants.mjs';
import { DOCS_NAV } from '../docs-data.mjs';
import { buildSearchIndex } from '../search-index.mjs';

describe('buildSearchIndex', () => {
  it('givenLiveCatalog_whenBuildSearchIndex_thenCoversEveryEntityWithBasePath', () => {
    const catalog = buildCatalog({ repoRoot: REPO_ROOT });
    const entries = buildSearchIndex(catalog, '/agent-skills');

    const expectedTotal =
      catalog.skills.length +
      DOCS_NAV.length +
      catalog.sharedStandards.length +
      catalog.workflows.length;

    assert.equal(entries.length, expectedTotal);

    const byType = entries.reduce((acc, item) => {
      acc[item.type] = (acc[item.type] ?? 0) + 1;
      return acc;
    }, {});

    assert.deepEqual(byType, {
      skill: catalog.skills.length,
      doc: DOCS_NAV.length,
      standard: catalog.sharedStandards.length,
      chain: catalog.workflows.length
    });

    for (const entry of entries) {
      assert.ok(entry.url.startsWith('/agent-skills/'), `unexpected url: ${entry.url}`);
      assert.ok(entry.title.length > 0);
    }
  });
});
