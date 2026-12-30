import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildInstallCommand } from '../command-builder.mjs';

const SAMPLE_IDES = [
  { id: 'antigravity', globalPath: '~/.gemini/config/skills', projectPath: './.agents/skills' },
  { id: 'cursor', globalPath: '~/.cursor/skills', projectPath: './.cursor/skills' }
];

describe('buildInstallCommand', () => {
  it('givenDefaultGlobalInstallWithAllSkills_whenBuild_thenOmitsScopeAndSkillsFlags', () => {
    const result = buildInstallCommand({
      action: 'install',
      ide: 'antigravity',
      scope: 'global',
      selectedSkills: ['a', 'b'],
      allSkillCount: 2,
      flags: { link: false, force: false, dryRun: false },
      includeClone: false,
      ides: SAMPLE_IDES
    });

    assert.equal(result.command, './scripts/install-skills.sh --ide antigravity');
    assert.equal(result.fullCommand, './scripts/install-skills.sh --ide antigravity');
    assert.equal(result.targetPath, '~/.gemini/config/skills');
    assert.equal(result.isAllSkills, true);
  });

  it('givenProjectScopePartialSkillsAndFlags_whenBuild_thenSortsSkillsAndIncludesAllFlags', () => {
    const result = buildInstallCommand({
      action: 'install',
      ide: 'cursor',
      scope: 'project',
      selectedSkills: ['java-code-reviewer', 'commit-message-generator', 'java-code-reviewer'],
      allSkillCount: 18,
      flags: { link: true, force: true, dryRun: true },
      includeClone: true,
      ides: SAMPLE_IDES
    });

    assert.equal(
      result.command,
      './scripts/install-skills.sh --ide cursor --scope project --skills commit-message-generator,java-code-reviewer --link --force --dry-run'
    );
    assert.equal(
      result.fullCommand,
      [
        'git clone https://github.com/mcakar-dev/agent-skills.git',
        'cd agent-skills',
        './scripts/install-skills.sh --ide cursor --scope project --skills commit-message-generator,java-code-reviewer --link --force --dry-run'
      ].join('\n')
    );
    assert.equal(result.targetPath, './.cursor/skills');
    assert.equal(result.selectedCount, 2);
    assert.equal(result.isAllSkills, false);
  });

  it('givenFullInstallAction_whenBuild_thenOmitsSingleIdeFlagAndReportsDeduplicatedTarget', () => {
    const result = buildInstallCommand({
      action: 'full-install',
      ide: 'cursor',
      scope: 'global',
      selectedSkills: [],
      allSkillCount: 18,
      flags: { link: true, force: false, dryRun: false },
      ides: SAMPLE_IDES
    });

    assert.equal(result.command, './scripts/install-skills.sh --full-install --link');
    assert.equal(result.targetPath, 'All 2 IDE directories (deduplicated)');
  });

  it('givenRemoveActionWithInstallOnlyFlags_whenBuild_thenStripsLinkAndForceFlags', () => {
    const result = buildInstallCommand({
      action: 'remove',
      ide: 'cursor',
      scope: 'project',
      selectedSkills: ['demo-generator'],
      allSkillCount: 18,
      flags: { link: true, force: true, dryRun: true },
      ides: SAMPLE_IDES
    });

    assert.equal(
      result.command,
      './scripts/install-skills.sh --remove --ide cursor --scope project --skills demo-generator --dry-run'
    );
  });

  it('givenStatusActionWithAndWithoutIde_whenBuild_thenFormatsStatusCommandCorrectly', () => {
    const filtered = buildInstallCommand({
      action: 'status',
      ide: 'cursor',
      scope: 'global',
      ides: SAMPLE_IDES
    });
    const unfiltered = buildInstallCommand({
      action: 'status',
      ide: '',
      scope: 'global',
      ides: SAMPLE_IDES
    });

    assert.equal(filtered.command, './scripts/install-skills.sh --status --ide cursor');
    assert.equal(unfiltered.command, './scripts/install-skills.sh --status');
    assert.equal(unfiltered.targetPath, 'All 2 IDE directories');
  });

  it('givenInteractiveAction_whenBuild_thenReturnsBareInstallerScript', () => {
    const result = buildInstallCommand({
      action: 'interactive',
      ide: 'cursor',
      scope: 'project',
      flags: { link: true, force: true, dryRun: true },
      ides: SAMPLE_IDES
    });

    assert.equal(result.command, './scripts/install-skills.sh');
    assert.equal(result.targetPath, 'Guided 5-action wizard');
  });
});
