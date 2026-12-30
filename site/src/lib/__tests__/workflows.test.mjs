import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SHARED_DIR, SHARED_MANIFEST_PATH, SKILLS_DIR } from '../constants.mjs';
import { loadSharedStandards } from '../parse-shared.mjs';
import { loadAllSkills } from '../parse-skills.mjs';
import { SKILL_WORKFLOWS, validateWorkflows } from '../workflows.mjs';

describe('workflows', () => {
  it('givenLiveRepositorySkills_whenValidateWorkflows_thenAll6ChainsPass', () => {
    const { mappingsBySkill } = loadSharedStandards(SHARED_DIR, SHARED_MANIFEST_PATH);
    const skills = loadAllSkills(SKILLS_DIR, mappingsBySkill);

    assert.equal(SKILL_WORKFLOWS.length, 6);
    assert.doesNotThrow(() => validateWorkflows(SKILL_WORKFLOWS, skills));
  });

  it('givenWorkflowReferencingUnknownSkill_whenValidateWorkflows_thenThrowsError', () => {
    const broken = [
      {
        id: 'broken-chain',
        steps: [{ skill: 'non-existent-skill', trigger: 't', produces: 'p', outputDir: 'o' }]
      }
    ];

    assert.throws(
      () => validateWorkflows(broken, [{ name: 'java-code-generator' }]),
      /unknown skill "non-existent-skill"/i
    );
  });
});
