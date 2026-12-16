#!/usr/bin/env node

'use strict';

const fs = require('fs');
const path = require('path');

const REQUIRED_SECTIONS = [
  { key: 'Overview', pattern: /overview|genel bakış/i },
  { key: 'Environments / Base URLs', pattern: /environments|ortamlar|base url/i },
  { key: 'Authentication', pattern: /authentication|kimlik doğrulama/i },
  { key: 'Endpoints', pattern: /endpoint/i },
  { key: 'Operational & Resilience', pattern: /operational|operasyonel|resilience|dayanıklılık/i },
  { key: 'Error Handling', pattern: /error|hata/i },
  { key: 'Examples (cURL)', pattern: /examples|örnek akış|curl/i },
  { key: 'Checklist / Go-Live', pattern: /checklist|kontrol listesi|entegrasyon adımları|go-live/i },
  { key: 'Versioning & Changelog', pattern: /versioning|versiyonlama|changelog|değişiklik geçmişi/i },
  { key: 'Support', pattern: /support|destek|iletişim/i }
];

const SECURITY_PATTERNS = [
  {
    name: 'Real 3-segment JWT token',
    regex: /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/
  },
  {
    name: 'AWS Access Key ID',
    regex: /\bAKIA[0-9A-Z]{16}\b/
  },
  {
    name: 'Private key block',
    regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/
  },
  {
    name: 'GitHub token',
    regex: /\b(?:ghp_[A-Za-z0-9]{10,}|github_pat_[A-Za-z0-9_]{10,})\b/
  },
  {
    name: 'Slack token',
    regex: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/
  },
  {
    name: 'Stripe live secret key',
    regex: /\bsk_live_[A-Za-z0-9]{10,}\b/
  }
];

function printHelp() {
  console.log([
    'API Integration Guide Static Validator',
    '',
    'USAGE:',
    '  validate-integration-doc.sh <file-or-dir>... [OPTIONS]',
    '',
    'OPTIONS:',
    '  --allow-verify             Allow unresolved [VERIFY] / [DOĞRULANMALI] markers',
    '  --skip-confluence-check    Skip * bullet and standalone bold blank-line checks',
    '  --help, -h                 Show this help message',
    '',
    'GATES:',
    '  [SECTIONS]     H1 title, metadata (Version + Last Updated), and core H2 sections',
    '  [JSON]         All ```json blocks must parse cleanly with JSON.parse',
    '  [FENCE]        Balanced code fences with no broken nested same-length backticks',
    '  [CONFLUENCE]   * bullets only, blank line after standalone bold labels, no backticked URLs, and no [ / ] in table cells',
    '  [SECURITY]     No real JWTs, private keys, or provider tokens',
    '  [HYGIENE]      No unresolved [VERIFY] markers or placeholder "..." / whitespace-only JSON values',
    '  [CURL]         At least one cURL shell block and no hardcoded Bearer tokens'
  ].join('\n'));
}

function parseArgs(argv) {
  const opts = {
    targets: [],
    allowVerify: false,
    skipConfluence: false,
    help: false
  };

  for (const arg of argv) {
    if (arg === '--allow-verify') {
      opts.allowVerify = true;
    } else if (arg === '--skip-confluence-check') {
      opts.skipConfluence = true;
    } else if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      opts.targets.push(arg);
    }
  }

  return opts;
}

function collectMarkdownFiles(targets) {
  const files = [];

  function walk(entryPath) {
    if (!fs.existsSync(entryPath)) {
      throw new Error(`Path not found: ${entryPath}`);
    }
    const stat = fs.statSync(entryPath);
    if (stat.isFile()) {
      if (entryPath.endsWith('.md')) {
        files.push(entryPath);
      } else {
        throw new Error(`Expected Markdown (.md) file: ${entryPath}`);
      }
    } else if (stat.isDirectory()) {
      const children = fs.readdirSync(entryPath).sort();
      for (const child of children) {
        if (child.startsWith('.')) continue;
        walk(path.join(entryPath, child));
      }
    }
  }

  for (const target of targets) {
    walk(target);
  }

  return files;
}

function isPlaceholderToken(token) {
  return (
    token.includes('<') ||
    token.includes('>') ||
    token.includes('$') ||
    token.includes('{') ||
    token.includes('}') ||
    /YOUR_/i.test(token) ||
    /EXAMPLE/i.test(token) ||
    /PLACEHOLDER/i.test(token)
  );
}

function inspectJsonValues(value, jsonPath, blockStartLine, addIssue) {
  if (typeof value === 'string') {
    if (value === '...') {
      addIssue('HYGIENE', blockStartLine, `Placeholder ellipsis "..." found at JSON path ${jsonPath}`);
    } else if (value.length > 0 && value.trim() === '') {
      addIssue('HYGIENE', blockStartLine, `Whitespace-only JSON string found at ${jsonPath}`);
    }
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((item, idx) => inspectJsonValues(item, `${jsonPath}[${idx}]`, blockStartLine, addIssue));
    return;
  }

  if (value !== null && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      inspectJsonValues(v, `${jsonPath}.${k}`, blockStartLine, addIssue);
    }
  }
}

function validateFile(filePath, opts) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const lines = raw.split(/\r?\n/);
  const issues = [];
  const label = filePath;

  function addIssue(gate, lineNo, message) {
    issues.push({ gate, lineNo, message });
  }

  let inFence = false;
  let fenceChar = '';
  let fenceLen = 0;
  let fenceOpenLine = 0;
  let currentBlock = null;
  const blocks = [];
  const h1Lines = [];
  const h2Headings = [];
  const outsideLines = [];

  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    const line = lines[i];
    const fenceMatch = line.match(/^[ ]{0,3}(`{3,}|~{3,})(.*)$/);

    if (!inFence) {
      if (fenceMatch) {
        const marker = fenceMatch[1];
        const char = marker[0];
        const rest = fenceMatch[2] || '';
        if (!(char === '`' && rest.includes('`'))) {
          inFence = true;
          fenceChar = char;
          fenceLen = marker.length;
          fenceOpenLine = lineNo;
          const lang = rest.trim().split(/\s+/)[0].toLowerCase();
          currentBlock = {
            lang,
            startLine: lineNo,
            lines: []
          };
          continue;
        }
      }
      outsideLines.push({ lineNo, line, index: i });
      if (/^#\s+\S/.test(line)) {
        h1Lines.push({ lineNo, text: line });
      }
      const h2Match = line.match(/^##\s+(.+)$/);
      if (h2Match) {
        h2Headings.push({ lineNo, text: h2Match[1].trim() });
      }
    } else {
      if (fenceMatch) {
        const marker = fenceMatch[1];
        const char = marker[0];
        const rest = fenceMatch[2] || '';
        if (char === fenceChar) {
          if (/^\s*$/.test(rest) && marker.length >= fenceLen) {
            inFence = false;
            fenceChar = '';
            fenceLen = 0;
            fenceOpenLine = 0;
            blocks.push(currentBlock);
            currentBlock = null;
            continue;
          }
          if (char === '`' && marker.length === fenceLen && !/^\s*$/.test(rest)) {
            addIssue(
              'FENCE',
              lineNo,
              `Broken nested backtick fence of length ${marker.length} inside open fence from line ${fenceOpenLine}`
            );
            inFence = false;
            fenceChar = '';
            fenceLen = 0;
            fenceOpenLine = 0;
            blocks.push(currentBlock);
            currentBlock = null;
            continue;
          }
        }
      }
      currentBlock.lines.push({ lineNo, line });
    }
  }

  if (inFence) {
    addIssue('FENCE', fenceOpenLine, 'Unclosed code fence');
    if (currentBlock) {
      blocks.push(currentBlock);
    }
  }

  // [SECTIONS]
  if (h1Lines.length === 0) {
    addIssue('SECTIONS', 1, 'Missing H1 document title (# ...)');
  }

  const headerWindow = outsideLines
    .filter((entry) => entry.lineNo <= 25)
    .map((entry) => entry.line)
    .join('\n');

  if (!/(?:Version|Versiyon)\s*:/i.test(headerWindow)) {
    addIssue('SECTIONS', 1, 'Missing metadata field: Version / Versiyon');
  }
  if (!/(?:Last Updated|Son Güncelleme)\s*:/i.test(headerWindow)) {
    addIssue('SECTIONS', 1, 'Missing metadata field: Last Updated / Son Güncelleme');
  }

  for (const req of REQUIRED_SECTIONS) {
    const matched = h2Headings.some((h) => req.pattern.test(h.text));
    if (!matched) {
      addIssue('SECTIONS', 1, `Missing required H2 section: ${req.key}`);
    }
  }

  // [JSON] & JSON placeholder hygiene
  for (const block of blocks) {
    if (block.lang === 'json') {
      const content = block.lines.map((entry) => entry.line).join('\n');
      try {
        const parsed = JSON.parse(content);
        inspectJsonValues(parsed, '$', block.startLine, addIssue);
      } catch (err) {
        addIssue('JSON', block.startLine, `Invalid JSON block: ${err.message}`);
      }
    }
  }

  // [CONFLUENCE]
  if (!opts.skipConfluence) {
    for (const entry of outsideLines) {
      const { lineNo, line, index } = entry;
      if (/^\s*-\s+/.test(line) && !/^\s*-\s+-\s+-/.test(line)) {
        addIssue('CONFLUENCE', lineNo, 'Dash "-" unordered list bullet found; use "*" for Confluence/Pandoc compatibility');
      }
      if (/^\*\*[^*]+:\*\*\s*$/.test(line)) {
        if (index + 1 < lines.length && lines[index + 1].trim() !== '') {
          addIssue('CONFLUENCE', lineNo, 'Standalone bold label must be followed by a blank line');
        }
      }
      if (/`[^`]*https?:\/\/[^`]*`/i.test(line)) {
        addIssue(
          'CONFLUENCE',
          lineNo,
          'Backticked http(s):// URL found; Pandoc emits {{https://...}} which breaks Confluence rendering — write the URL without backticks or inside a fenced code block'
        );
      }
      if (/^\s*\|.*\|\s*$/.test(line) && !/^\s*\|[\s:|-]+\|\s*$/.test(line)) {
        const cleanedTableRow = line
          .replace(/\[[^[\]]+\]\((?:https?:\/\/|mailto:|#)[^()\s]+\)/g, '')
          .replace(/\[(VERIFY|DOĞRULANMALI)\]/gi, '');
        if (/[[\]]/.test(cleanedTableRow)) {
          addIssue(
            'CONFLUENCE',
            lineNo,
            'Square brackets "[" or "]" inside a Markdown table row break Confluence JIRA Wiki Markup import (unmigrated-wiki-markup); use a dedicated sub-table for array item fields or a fenced text block for regexes'
          );
        }
      }
    }
  }

  // [SECURITY] & [VERIFY] across all lines
  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    const line = lines[i];

    for (const pat of SECURITY_PATTERNS) {
      if (pat.regex.test(line)) {
        addIssue('SECURITY', lineNo, `Potential secret leak detected (${pat.name})`);
      }
    }

    const bearerMatch = line.match(/Authorization:\s*Bearer\s+([^\s"']+)/i);
    if (bearerMatch) {
      const token = bearerMatch[1];
      if (token.length >= 32 && !isPlaceholderToken(token)) {
        addIssue('SECURITY', lineNo, 'Hardcoded long Bearer token detected; use a placeholder such as <ACCESS_TOKEN> or ${ACCESS_TOKEN}');
      }
    }

    if (!opts.allowVerify && /\[(VERIFY|DOĞRULANMALI)\]/i.test(line)) {
      addIssue('HYGIENE', lineNo, 'Unresolved [VERIFY] / [DOĞRULANMALI] marker found');
    }
  }

  // [CURL]
  const shellBlocks = blocks.filter((b) => b.lang === 'bash' || b.lang === 'sh' || b.lang === 'shell' || b.lang === 'zsh' || b.lang === '');
  let hasCurl = false;
  for (const block of shellBlocks) {
    for (const entry of block.lines) {
      if (/\bcurl\b/.test(entry.line)) {
        hasCurl = true;
      }
      const curlBearer = entry.line.match(/Authorization:\s*Bearer\s+([^\s"']+)/i);
      if (curlBearer) {
        const tok = curlBearer[1];
        if (tok.length >= 16 && !isPlaceholderToken(tok)) {
          addIssue('CURL', entry.lineNo, 'Hardcoded Bearer token in shell/cURL block; use ${ACCESS_TOKEN} or <ACCESS_TOKEN>');
        }
      }
    }
  }
  if (!hasCurl) {
    addIssue('CURL', 1, 'Missing executable cURL example inside a fenced shell block');
  }

  return { label, issues };
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }

  if (opts.help) {
    printHelp();
    process.exit(0);
  }

  if (opts.targets.length === 0) {
    console.error('Error: Provide at least one Markdown file or directory. Use --help for usage.');
    process.exit(1);
  }

  let files;
  try {
    files = collectMarkdownFiles(opts.targets);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }

  if (files.length === 0) {
    console.error('Error: No Markdown (.md) files found in target path(s).');
    process.exit(1);
  }

  let totalIssues = 0;
  for (const filePath of files) {
    const res = validateFile(filePath, opts);
    if (res.issues.length === 0) {
      console.log(`PASS: ${res.label} (0 issues)`);
    } else {
      console.error(`FAIL: ${res.label} (${res.issues.length} issue(s))`);
      for (const issue of res.issues) {
        console.error(`  [${issue.gate}] ${res.label}:${issue.lineNo} ${issue.message}`);
      }
      totalIssues += res.issues.length;
    }
  }

  if (totalIssues > 0) {
    console.error(`\nValidation failed: ${files.length} file(s) checked, ${totalIssues} issue(s) found.`);
    process.exit(1);
  }

  console.log(`\nValidation passed: ${files.length} file(s) checked, 0 issue(s).`);
}

main();
