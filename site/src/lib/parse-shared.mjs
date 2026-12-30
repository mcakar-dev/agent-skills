import fs from 'node:fs';
import path from 'node:path';

const HEADING_H1_PATTERN = /^# (.+)$/m;
const MANIFEST_FIELD_COUNT = 3;

export function parseSharedManifest(content) {
  if (typeof content !== 'string') {
    throw new TypeError('Expected shared manifest content to be a string.');
  }

  const entries = [];
  const lines = content.split(/\r?\n/);

  for (let index = 0; index < lines.length; index += 1) {
    const trimmed = lines[index].trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const parts = trimmed.split('|').map((part) => part.trim());
    if (parts.length !== MANIFEST_FIELD_COUNT || parts.some((part) => !part)) {
      throw new Error(
        `Invalid manifest.conf entry at line ${index + 1}: "${trimmed}". Expected "shared_file|target_skill|dest_rel_path".`
      );
    }

    const [sharedFile, skillName, destRelPath] = parts;
    entries.push({ sharedFile, skillName, destRelPath });
  }

  return entries;
}

function extractTitle(markdown, fallbackName) {
  const match = markdown.match(HEADING_H1_PATTERN);
  return match ? match[1].trim() : fallbackName;
}

function countLines(content) {
  if (!content) {
    return 0;
  }
  return content.split(/\r?\n/).length;
}

function addMappingEntry(targetMap, key, entry) {
  if (!targetMap.has(key)) {
    targetMap.set(key, []);
  }
  targetMap.get(key).push(entry);
}

export function loadSharedStandards(sharedDir, manifestPath) {
  const manifestContent = fs.readFileSync(manifestPath, 'utf8');
  const mappings = parseSharedManifest(manifestContent);

  const mappingsBySkill = new Map();
  const mappingsByStandard = new Map();

  for (const mapping of mappings) {
    const standardId = mapping.sharedFile.replace(/\.md$/, '');
    addMappingEntry(mappingsBySkill, mapping.skillName, {
      id: standardId,
      sharedFile: mapping.sharedFile,
      destRelPath: mapping.destRelPath
    });
    addMappingEntry(mappingsByStandard, mapping.sharedFile, {
      skillName: mapping.skillName,
      destRelPath: mapping.destRelPath
    });
  }

  const markdownFiles = fs
    .readdirSync(sharedDir)
    .filter((filename) => filename.endsWith('.md'))
    .sort((a, b) => a.localeCompare(b));

  const standards = markdownFiles.map((filename) => {
    const filePath = path.join(sharedDir, filename);
    const markdown = fs.readFileSync(filePath, 'utf8');
    const id = filename.replace(/\.md$/, '');
    const mappedSkills = mappingsByStandard.get(filename) ?? [];
    const usedBySkills = [...new Set(mappedSkills.map((item) => item.skillName))].sort((a, b) =>
      a.localeCompare(b)
    );

    return {
      id,
      filename,
      title: extractTitle(markdown, id),
      lineCount: countLines(markdown),
      usedBySkills,
      mappings: mappedSkills.sort((a, b) => a.skillName.localeCompare(b.skillName)),
      markdown
    };
  });

  const knownFiles = new Set(markdownFiles);
  for (const mapping of mappings) {
    if (!knownFiles.has(mapping.sharedFile)) {
      throw new Error(
        `Shared manifest references missing standard file "${mapping.sharedFile}" for skill "${mapping.skillName}".`
      );
    }
  }

  return { standards, mappings, mappingsBySkill, mappingsByStandard };
}
