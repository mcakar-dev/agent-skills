import fs from 'node:fs';
import path from 'node:path';
import {
  IGNORED_FILENAMES,
  SKILL_CATEGORY_MAP,
  SUPPORT_DIRECTORIES,
  getCategoryById
} from './constants.mjs';
import { parseFrontmatter } from './parse-frontmatter.mjs';

const H1_PATTERN = /^# (.+)$/m;
const WORKFLOW_HEADING_PATTERN = /^## [^\n]*workflow[^\n]*$/im;
const FENCED_BLOCK_PATTERN = /```[^\n]*\r?\n([\s\S]*?)```/;
const CHECKLIST_ITEM_PATTERN = /^-\s+\[\s*[xX ]?\s*\]\s+(.+)$/gm;
const WHEN_TO_USE_SECTION_PATTERN = /## When to use this skill[ \t]*\r?\n([\s\S]*?)(?=\r?\n## |$)/i;
const BULLET_ITEM_PATTERN = /^[-*]\s+(.+)$/gm;

function countLines(content) {
  if (!content) {
    return 0;
  }
  return content.split(/\r?\n/).length;
}

export function extractWorkflowPhases(body) {
  const headingMatch = body.match(WORKFLOW_HEADING_PATTERN);
  if (!headingMatch || headingMatch.index === undefined) {
    return [];
  }

  const afterHeading = body.slice(headingMatch.index + headingMatch[0].length);
  const nextSectionIndex = afterHeading.search(/\r?\n## /);
  const sectionBody =
    nextSectionIndex === -1 ? afterHeading : afterHeading.slice(0, nextSectionIndex);

  const blockMatch = sectionBody.match(FENCED_BLOCK_PATTERN);
  if (!blockMatch) {
    return [];
  }

  return [...blockMatch[1].matchAll(CHECKLIST_ITEM_PATTERN)].map((match) => match[1].trim());
}

export function extractWhenToUse(body) {
  const sectionMatch = body.match(WHEN_TO_USE_SECTION_PATTERN);
  if (!sectionMatch) {
    return [];
  }

  return [...sectionMatch[1].matchAll(BULLET_ITEM_PATTERN)].map((match) => match[1].trim());
}

function collectFilesRecursively(baseDir, currentDir) {
  if (!fs.existsSync(currentDir)) {
    return [];
  }

  const entries = fs
    .readdirSync(currentDir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name));
  const files = [];

  for (const entry of entries) {
    if (IGNORED_FILENAMES.has(entry.name)) {
      continue;
    }

    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFilesRecursively(baseDir, fullPath));
    } else if (entry.isFile()) {
      const relativePath = path.relative(baseDir, fullPath).split(path.sep).join('/');
      files.push(relativePath);
    }
  }

  return files;
}

export function listSkillSupportFiles(skillDir) {
  const result = {
    references: [],
    assets: [],
    scripts: []
  };

  for (const subdir of SUPPORT_DIRECTORIES) {
    const targetDir = path.join(skillDir, subdir);
    result[subdir] = collectFilesRecursively(skillDir, targetDir);
  }

  return result;
}

export function parseSkillDirectory(skillDir, sharedMappingsBySkill = new Map()) {
  const dirName = path.basename(skillDir);
  const skillMdPath = path.join(skillDir, 'SKILL.md');

  if (!fs.existsSync(skillMdPath)) {
    throw new Error(`Missing SKILL.md in skill directory "${dirName}".`);
  }

  const rawContent = fs.readFileSync(skillMdPath, 'utf8');
  const { attributes, body } = parseFrontmatter(rawContent);

  if (!attributes.name || attributes.name !== dirName) {
    throw new Error(
      `Skill frontmatter name "${attributes.name ?? ''}" does not match directory "${dirName}".`
    );
  }

  if (!attributes.description) {
    throw new Error(`Skill "${dirName}" is missing a frontmatter description.`);
  }

  const titleMatch = body.match(H1_PATTERN);
  const categoryId = SKILL_CATEGORY_MAP[dirName] ?? 'other';
  const category = getCategoryById(categoryId);
  const mappedStandards = sharedMappingsBySkill.get(dirName) ?? [];
  const sharedStandards = [...mappedStandards].sort((a, b) => a.id.localeCompare(b.id));
  const metadata =
    attributes.metadata && typeof attributes.metadata === 'object' ? attributes.metadata : {};

  return {
    name: dirName,
    title: titleMatch ? titleMatch[1].trim() : dirName,
    description: attributes.description,
    compatibility: attributes.compatibility ?? '',
    metadata,
    category: category.id,
    categoryLabel: category.label,
    categoryAccent: category.accent,
    whenToUse: extractWhenToUse(body),
    phases: extractWorkflowPhases(body),
    lineCount: countLines(rawContent),
    supportFiles: listSkillSupportFiles(skillDir),
    sharedStandards,
    bodyMarkdown: body
  };
}

export function loadAllSkills(skillsDir, sharedMappingsBySkill = new Map()) {
  const entries = fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name));

  return entries.map((entry) =>
    parseSkillDirectory(path.join(skillsDir, entry.name), sharedMappingsBySkill)
  );
}
