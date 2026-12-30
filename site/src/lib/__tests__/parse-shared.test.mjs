import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, it } from 'node:test';
import { SHARED_DIR, SHARED_MANIFEST_PATH } from '../constants.mjs';
import { loadSharedStandards, parseSharedManifest } from '../parse-shared.mjs';

describe('parse-shared', () => {
  it('givenManifestWithCommentsAndEntries_whenParse_thenReturnsStructuredMappings', () => {
    const content = [
      '# Comment line',
      '',
      'java-coding-standards.md|java-code-generator|references/SHARED_JAVA_CODING.md',
      'bash-standards.md|bash-script-reviewer|references/SHARED_BASH_STANDARDS.md'
    ].join('\n');

    const entries = parseSharedManifest(content);

    assert.deepEqual(entries, [
      {
        sharedFile: 'java-coding-standards.md',
        skillName: 'java-code-generator',
        destRelPath: 'references/SHARED_JAVA_CODING.md'
      },
      {
        sharedFile: 'bash-standards.md',
        skillName: 'bash-script-reviewer',
        destRelPath: 'references/SHARED_BASH_STANDARDS.md'
      }
    ]);
  });

  it('givenMalformedManifestLine_whenParse_thenThrowsError', () => {
    assert.throws(() => parseSharedManifest('only-two|fields'), /Invalid manifest\.conf entry/i);
  });

  it('givenLiveSharedDirectory_whenLoadSharedStandards_thenMatchesMarkdownFileCount', () => {
    const { standards, mappings } = loadSharedStandards(SHARED_DIR, SHARED_MANIFEST_PATH);
    const diskCount = fs.readdirSync(SHARED_DIR).filter((name) => name.endsWith('.md')).length;

    assert.ok(diskCount >= 1);
    assert.equal(standards.length, diskCount);
    assert.ok(mappings.length >= 1);

    const turkishTerms = standards.find((item) => item.id === 'turkish-technical-terms');
    assert.ok(turkishTerms);
    assert.ok(turkishTerms.usedBySkills.includes('eng-to-tr-translator'));
  });
});
