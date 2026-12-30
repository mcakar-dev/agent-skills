import fs from 'node:fs';
import path from 'node:path';
import {
  FALLBACK_CATEGORY,
  IDE_DISPLAY_METADATA,
  REPO_ROOT,
  SKILL_CATEGORIES,
  SKILL_CATEGORY_MAP
} from './constants.mjs';
import { WORKSPACE_DIRECTORIES } from './docs-data.mjs';
import { loadIdeCatalog } from './parse-ides.mjs';
import { loadSharedStandards } from './parse-shared.mjs';
import { loadAllSkills } from './parse-skills.mjs';
import { SKILL_WORKFLOWS, validateWorkflows } from './workflows.mjs';

function countSkillSupportFiles(skill) {
  return (
    skill.supportFiles.references.length +
    skill.supportFiles.assets.length +
    skill.supportFiles.scripts.length
  );
}

function buildCategorySummaries(skills) {
  const byCategory = new Map();

  for (const skill of skills) {
    if (!byCategory.has(skill.category)) {
      byCategory.set(skill.category, []);
    }
    byCategory.get(skill.category).push(skill);
  }

  const ordered = SKILL_CATEGORIES.map((category) => ({
    ...category,
    skills: byCategory.get(category.id) ?? []
  })).filter((category) => category.skills.length > 0);

  const uncategorized = byCategory.get(FALLBACK_CATEGORY.id) ?? [];
  if (uncategorized.length > 0) {
    ordered.push({
      ...FALLBACK_CATEGORY,
      skills: uncategorized
    });
  }

  return ordered;
}

function validateReferentialIntegrity(skills, sharedMappings) {
  const knownSkillNames = new Set(skills.map((skill) => skill.name));

  for (const mapping of sharedMappings) {
    if (!knownSkillNames.has(mapping.skillName)) {
      throw new Error(
        `Shared manifest references unknown skill "${mapping.skillName}" for "${mapping.sharedFile}".`
      );
    }
  }
}

export function validateCategoryParity(skills, categoryMap = SKILL_CATEGORY_MAP, categories = SKILL_CATEGORIES) {
  const knownSkillNames = new Set(skills.map((skill) => skill.name));
  const knownCategoryIds = new Set(categories.map((category) => category.id));

  for (const skill of skills) {
    const mappedCategory = categoryMap[skill.name];
    if (!mappedCategory) {
      throw new Error(
        `Skill "${skill.name}" is missing from SKILL_CATEGORY_MAP in constants.mjs.`
      );
    }
    if (!knownCategoryIds.has(mappedCategory)) {
      throw new Error(
        `Skill "${skill.name}" maps to unknown category "${mappedCategory}".`
      );
    }
  }

  for (const mappedSkillName of Object.keys(categoryMap)) {
    if (!knownSkillNames.has(mappedSkillName)) {
      throw new Error(
        `SKILL_CATEGORY_MAP contains stale skill "${mappedSkillName}" not found in skills/.`
      );
    }
  }
}

export function validateIdeMetadataParity(ides, displayMetadata = IDE_DISPLAY_METADATA) {
  const knownIdeIds = new Set(ides.map((ide) => ide.id));

  for (const ide of ides) {
    if (!displayMetadata[ide.id]) {
      throw new Error(
        `IDE "${ide.id}" from config.sh is missing display metadata in IDE_DISPLAY_METADATA.`
      );
    }
  }

  for (const metaId of Object.keys(displayMetadata)) {
    if (!knownIdeIds.has(metaId)) {
      throw new Error(
        `IDE_DISPLAY_METADATA contains stale IDE "${metaId}" not present in config.sh.`
      );
    }
  }
}

export function validateWorkspaceDirectories(workspaceDirs = WORKSPACE_DIRECTORIES, skills = []) {
  const knownSkillNames = new Set(skills.map((skill) => skill.name));

  for (const dir of workspaceDirs) {
    for (const producer of dir.producers) {
      if (!knownSkillNames.has(producer)) {
        throw new Error(
          `Workspace directory "${dir.path}" references unknown producer skill "${producer}".`
        );
      }
    }
  }
}

export function buildCatalog(options = {}) {
  const repoRoot = options.repoRoot ?? REPO_ROOT;
  const skillsDir = path.join(repoRoot, 'skills');
  const sharedDir = path.join(repoRoot, 'shared');
  const manifestPath = path.join(sharedDir, 'manifest.conf');
  const ideConfigPath = path.join(repoRoot, 'scripts', 'lib', 'config.sh');
  const contributingPath = path.join(repoRoot, 'CONTRIBUTING.md');

  const { standards, mappings, mappingsBySkill } = loadSharedStandards(sharedDir, manifestPath);
  const skills = loadAllSkills(skillsDir, mappingsBySkill);
  const ides = loadIdeCatalog(ideConfigPath);
  const contributingMarkdown = fs.existsSync(contributingPath)
    ? fs.readFileSync(contributingPath, 'utf8')
    : '';

  validateReferentialIntegrity(skills, mappings);
  validateCategoryParity(skills);
  validateIdeMetadataParity(ides);
  validateWorkspaceDirectories(WORKSPACE_DIRECTORIES, skills);
  validateWorkflows(SKILL_WORKFLOWS, skills);

  const categories = buildCategorySummaries(skills);
  const totalPhases = skills.reduce((sum, skill) => sum + skill.phases.length, 0);
  const totalSupportFiles = skills.reduce((sum, skill) => sum + countSkillSupportFiles(skill), 0);

  return {
    stats: {
      skillCount: skills.length,
      ideCount: ides.length,
      sharedStandardCount: standards.length,
      workflowCount: SKILL_WORKFLOWS.length,
      totalPhases,
      totalSupportFiles
    },
    categories,
    skills,
    sharedStandards: standards,
    ides,
    workflows: SKILL_WORKFLOWS,
    contributingMarkdown
  };
}
