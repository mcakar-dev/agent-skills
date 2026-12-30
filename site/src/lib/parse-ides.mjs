import fs from 'node:fs';
import { IDE_DISPLAY_METADATA } from './constants.mjs';

const SUPPORTED_IDES_PATTERN = /SUPPORTED_IDES="([^"]+)"/;
const CASE_ECHO_PATTERN = /^\s*([a-z0-9_|-]+)\)\s*echo\s+"([^"]+)"\s*;;\s*$/;

function extractScopeBlock(content, scopeName) {
  const blockPattern = new RegExp(
    `\\b${scopeName}\\)\\s*\\n\\s*case "\\$ide" in\\s*\\n([\\s\\S]*?)\\n\\s*esac`,
    'm'
  );
  const match = content.match(blockPattern);
  if (!match) {
    throw new Error(`Could not locate "${scopeName}" IDE path block in config.sh.`);
  }
  return match[1];
}

function parseScopePaths(blockContent) {
  const pathMap = new Map();
  const lines = blockContent.split(/\r?\n/);

  for (const line of lines) {
    const match = line.match(CASE_ECHO_PATTERN);
    if (!match) {
      continue;
    }

    const keys = match[1].split('|').map((key) => key.trim());
    const rawTemplate = match[2];

    for (const key of keys) {
      if (key === '*') {
        continue;
      }
      pathMap.set(key, rawTemplate);
    }
  }

  return pathMap;
}

function formatDisplayPath(rawTemplate) {
  return rawTemplate.replace(/^\$HOME\//, '~/').replace(/^\$\{project_root\}\//, './');
}

export function parseIdeConfig(configShContent) {
  if (typeof configShContent !== 'string') {
    throw new TypeError('Expected config.sh content to be a string.');
  }

  const supportedMatch = configShContent.match(SUPPORTED_IDES_PATTERN);
  if (!supportedMatch) {
    throw new Error('Could not find SUPPORTED_IDES declaration in config.sh.');
  }

  const ideIds = supportedMatch[1].trim().split(/\s+/).filter(Boolean);
  if (ideIds.length === 0) {
    throw new Error('SUPPORTED_IDES declaration in config.sh is empty.');
  }

  const globalPaths = parseScopePaths(extractScopeBlock(configShContent, 'global'));
  const projectPaths = parseScopePaths(extractScopeBlock(configShContent, 'project'));

  return ideIds.map((id) => {
    const globalTemplate = globalPaths.get(id);
    const projectTemplate = projectPaths.get(id);

    if (!globalTemplate) {
      throw new Error(`Missing global installation path for IDE "${id}" in config.sh.`);
    }
    if (!projectTemplate) {
      throw new Error(`Missing project installation path for IDE "${id}" in config.sh.`);
    }

    const displayMeta = IDE_DISPLAY_METADATA[id] ?? { displayName: id, aliases: [] };

    return {
      id,
      displayName: displayMeta.displayName,
      aliases: [...displayMeta.aliases],
      globalPath: formatDisplayPath(globalTemplate),
      projectPath: formatDisplayPath(projectTemplate),
      globalTemplate,
      projectTemplate
    };
  });
}

export function loadIdeCatalog(configPath) {
  const content = fs.readFileSync(configPath, 'utf8');
  return parseIdeConfig(content);
}
