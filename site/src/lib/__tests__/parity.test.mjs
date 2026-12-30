import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { renderBrandIconSvg } from '../brand-icon.mjs';
import {
  validateCategoryParity,
  validateIdeMetadataParity,
  validateWorkspaceDirectories
} from '../catalog.mjs';
import { ASSETS_SRC_DIR, REPO_ROOT } from '../constants.mjs';
import { CLI_FLAGS_REFERENCE } from '../docs-data.mjs';

function extractLongFlags(text) {
  return [...new Set([...text.matchAll(/--[a-z][a-z0-9-]*/g)].map((match) => match[0]))].sort(
    (a, b) => a.localeCompare(b)
  );
}

describe('repository parity guards', () => {
  it('givenLogoSvg_whenComparedToBrandIconGenerator_thenMatchesByteForByte', () => {
    const logoPath = path.join(ASSETS_SRC_DIR, 'logo.svg');
    const diskSvg = fs.readFileSync(logoPath, 'utf8');

    assert.equal(diskSvg, renderBrandIconSvg());
  });

  it('givenCliFlagsReference_whenComparedToInstallerHelp_thenMatchesBidirectionally', () => {
    const installerPath = path.join(REPO_ROOT, 'scripts', 'install-skills.sh');
    const helpOutput = execFileSync('bash', [installerPath, '--help'], { encoding: 'utf8' });

    const helpFlags = extractLongFlags(helpOutput);
    const docsFlags = extractLongFlags(CLI_FLAGS_REFERENCE.map((item) => item.flag).join(' '));

    assert.deepEqual(docsFlags, helpFlags);
  });

  it('givenMissingOrStaleCategoryMap_whenValidateCategoryParity_thenThrowsError', () => {
    assert.throws(
      () => validateCategoryParity([{ name: 'new-skill' }], {}, [{ id: 'java' }]),
      /missing from SKILL_CATEGORY_MAP/i
    );
    assert.throws(
      () =>
        validateCategoryParity(
          [{ name: 'alpha' }],
          { alpha: 'java', stale: 'java' },
          [{ id: 'java' }]
        ),
      /stale skill "stale"/i
    );
    assert.throws(
      () => validateCategoryParity([{ name: 'alpha' }], { alpha: 'unknown' }, [{ id: 'java' }]),
      /unknown category "unknown"/i
    );
  });

  it('givenMissingOrStaleIdeMetadata_whenValidateIdeMetadataParity_thenThrowsError', () => {
    assert.throws(
      () => validateIdeMetadataParity([{ id: 'new-ide' }], {}),
      /missing display metadata/i
    );
    assert.throws(
      () => validateIdeMetadataParity([{ id: 'cursor' }], { cursor: {}, old: {} }),
      /stale IDE "old"/i
    );
  });

  it('givenUnknownWorkspaceProducer_whenValidateWorkspaceDirectories_thenThrowsError', () => {
    assert.throws(
      () =>
        validateWorkspaceDirectories(
          [{ path: 'custom/', producers: ['missing-skill'] }],
          [{ name: 'document-generator' }]
        ),
      /unknown producer skill "missing-skill"/i
    );
  });
});
