const FRONTMATTER_DELIMITER_PATTERN = /^---[ \t]*$/;
const TOP_LEVEL_KEY_PATTERN = /^([a-zA-Z0-9_-]+):[ \t]*(.*)$/;
const NESTED_KEY_PATTERN = /^[ \t]+([a-zA-Z0-9_-]+):[ \t]*(.*)$/;
const INDENTED_LINE_PATTERN = /^[ \t]+(.*)$/;

function stripQuotes(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function isBlockScalarIndicator(value) {
  return value === '>' || value === '|' || value === '>-' || value === '|-';
}

function appendMultilineValue(current, line) {
  const trimmed = line.trim();
  if (!trimmed) {
    return current;
  }
  return current ? `${current} ${trimmed}` : trimmed;
}

function parseFrontmatterLines(lines) {
  const attributes = {};
  let currentKey = null;
  let currentMode = null;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    if (INDENTED_LINE_PATTERN.test(rawLine) && currentKey !== null) {
      if (currentMode === 'map' || (currentMode === 'pending' && NESTED_KEY_PATTERN.test(rawLine))) {
        const nestedMatch = rawLine.match(NESTED_KEY_PATTERN);
        if (nestedMatch) {
          if (currentMode === 'pending') {
            attributes[currentKey] = {};
            currentMode = 'map';
          }
          attributes[currentKey][nestedMatch[1]] = stripQuotes(nestedMatch[2]);
          continue;
        }
      }

      if (currentMode === 'pending') {
        attributes[currentKey] = '';
        currentMode = 'scalar';
      }
      attributes[currentKey] = appendMultilineValue(String(attributes[currentKey]), rawLine);
      continue;
    }

    const topMatch = rawLine.match(TOP_LEVEL_KEY_PATTERN);
    if (!topMatch) {
      throw new Error(`Invalid YAML frontmatter line: "${rawLine}"`);
    }

    const [, key, rawValue] = topMatch;
    const value = rawValue.trim();
    currentKey = key;

    if (!value) {
      attributes[key] = '';
      currentMode = 'pending';
    } else if (isBlockScalarIndicator(value)) {
      attributes[key] = '';
      currentMode = 'scalar';
    } else {
      attributes[key] = stripQuotes(value);
      currentMode = 'scalar';
    }
  }

  return attributes;
}

export function parseFrontmatter(markdown) {
  if (typeof markdown !== 'string') {
    throw new TypeError('Expected markdown content to be a string.');
  }

  const lines = markdown.split(/\r?\n/);
  if (lines.length === 0 || !FRONTMATTER_DELIMITER_PATTERN.test(lines[0])) {
    throw new Error('Missing opening YAML frontmatter delimiter (---).');
  }

  let closingIndex = -1;
  for (let index = 1; index < lines.length; index += 1) {
    if (FRONTMATTER_DELIMITER_PATTERN.test(lines[index])) {
      closingIndex = index;
      break;
    }
  }

  if (closingIndex === -1) {
    throw new Error('Missing closing YAML frontmatter delimiter (---).');
  }

  const attributes = parseFrontmatterLines(lines.slice(1, closingIndex));
  const body = lines.slice(closingIndex + 1).join('\n').replace(/^\n+/, '');

  return { attributes, body };
}
