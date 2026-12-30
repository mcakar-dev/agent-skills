import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseFrontmatter } from '../parse-frontmatter.mjs';

describe('parseFrontmatter', () => {
  it('givenValidSingleLineFrontmatter_whenParse_thenReturnsAttributesAndBody', () => {
    const input = [
      '---',
      'name: sample-skill',
      'description: Does something useful.',
      'compatibility: "Requires Node 22+"',
      '---',
      '',
      '# Sample Skill',
      '',
      'Body content.'
    ].join('\n');

    const result = parseFrontmatter(input);

    assert.deepEqual(result.attributes, {
      name: 'sample-skill',
      description: 'Does something useful.',
      compatibility: 'Requires Node 22+'
    });
    assert.equal(result.body, '# Sample Skill\n\nBody content.');
  });

  it('givenNestedMetadataMap_whenParse_thenReturnsOneLevelObject', () => {
    const input = [
      '---',
      'name: skill-creator',
      'description: Creates skills.',
      'metadata:',
      '  version: "2.0"',
      '  owner: oss',
      '---',
      '# Title'
    ].join('\n');

    const result = parseFrontmatter(input);

    assert.deepEqual(result.attributes.metadata, {
      version: '2.0',
      owner: 'oss'
    });
  });

  it('givenMultilineDescription_whenParse_thenJoinsLinesWithSpaces', () => {
    const input = [
      '---',
      'name: multiline-skill',
      'description: >',
      '  First line of description',
      '  second line of description.',
      '---',
      '# Title'
    ].join('\n');

    const result = parseFrontmatter(input);

    assert.equal(
      result.attributes.description,
      'First line of description second line of description.'
    );
  });

  it('givenMissingOpeningDelimiter_whenParse_thenThrowsError', () => {
    assert.throws(() => parseFrontmatter('# No frontmatter'), /opening YAML frontmatter/i);
  });

  it('givenMissingClosingDelimiter_whenParse_thenThrowsError', () => {
    assert.throws(() => parseFrontmatter('---\nname: broken\n# Title'), /closing YAML frontmatter/i);
  });
});
