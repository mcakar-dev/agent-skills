import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { SHARED_DIR, SHARED_MANIFEST_PATH, SKILLS_DIR } from '../constants.mjs';
import { loadSharedStandards } from '../parse-shared.mjs';
import {
  extractWhenToUse,
  extractWorkflowPhases,
  loadAllSkills,
  parseSkillDirectory
} from '../parse-skills.mjs';

describe('parse-skills', () => {
  it('givenWorkflowSectionAndLaterChecklist_whenExtractPhases_thenReturnsOnlyWorkflowBlockItems', () => {
    const body = [
      '# Skill Creator',
      '',
      '## Skill creation workflow',
      '',
      'Track progress:',
      '```',
      'Progress:',
      '- [ ] Step 1: Gather requirements',
      '- [ ] Step 2: Scaffold files',
      '```',
      '',
      '## Validation checklist',
      '',
      '- [ ] Extra item outside workflow block'
    ].join('\n');

    const phases = extractWorkflowPhases(body);

    assert.deepEqual(phases, ['Step 1: Gather requirements', 'Step 2: Scaffold files']);
  });

  it('givenAsteriskAndDashBullets_whenExtractWhenToUse_thenReturnsAllItems', () => {
    const body = [
      '## When to use this skill',
      '',
      'Activate when:',
      '* Generating API docs',
      '- Auditing existing docs',
      '',
      '## Next section'
    ].join('\n');

    const bullets = extractWhenToUse(body);

    assert.deepEqual(bullets, ['Generating API docs', 'Auditing existing docs']);
  });

  it('givenFixtureSkillWithMismatchedName_whenParseSkillDirectory_thenThrowsError', () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-mismatch-'));
    const skillDir = path.join(tmpRoot, 'expected-name');
    fs.mkdirSync(skillDir);
    fs.writeFileSync(
      path.join(skillDir, 'SKILL.md'),
      '---\nname: wrong-name\ndescription: Test.\n---\n# Title\n',
      'utf8'
    );

    try {
      assert.throws(() => parseSkillDirectory(skillDir), /does not match directory/i);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it('givenLiveRepositorySkills_whenLoadAllSkills_thenMatchesDirectoryCountAndRules', () => {
    const { mappingsBySkill } = loadSharedStandards(SHARED_DIR, SHARED_MANIFEST_PATH);
    const skills = loadAllSkills(SKILLS_DIR, mappingsBySkill);
    const diskSkillCount = fs
      .readdirSync(SKILLS_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory()).length;

    assert.ok(diskSkillCount >= 1);
    assert.equal(skills.length, diskSkillCount);

    for (const skill of skills) {
      assert.ok(skill.name.length > 0);
      assert.ok(skill.title.length > 0);
      assert.ok(skill.description.length > 0);
      assert.ok(skill.phases.length >= 4 && skill.phases.length <= 7, `${skill.name} phases=${skill.phases.length}`);
      assert.ok(skill.lineCount <= 500, `${skill.name} exceeds 500 lines (${skill.lineCount})`);
    }

    const skillCreator = skills.find((skill) => skill.name === 'skill-creator');
    assert.ok(skillCreator);
    assert.equal(skillCreator.phases.length, 6);
    assert.equal(skillCreator.metadata.version, '2.0');
  });
});
