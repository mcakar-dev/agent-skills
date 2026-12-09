'use strict';

const fs = require('fs');
const path = require('path');

const SCHEMA_V2_1 = 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json';
const VALID_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']);
const SENSITIVE_KEY_RE = /(token|password|secret|apikey|api_key|privatekey|private_key|credential)/i;
const NON_SECRET_SUFFIX_RE = /(url|host|path|header|issuedat|ttl|expiry|expires|timeout|name|keyname)$/i;
const AUTH_PATH_RE = /\/(login|authenticate|auth\/token|oauth\/token|signin)(\/|$|\?)/i;
const JWT_RE = /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/;
const HARDCODED_BEARER_RE = /Bearer\s+(?!\{\{)[A-Za-z0-9._~+/-]{12,}/i;
const CLOUD_KEY_RE = /(AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,})/;
const VAULT_REF_RE = /^\{\{vault:[^}]+\}\}$/;

function printHelp() {
    console.log([
        'Postman Collection v2.1 Static Validator (strict mode)',
        '',
        'Usage:',
        '  validate-collection.js <file-or-dir>... [--env <env-template.json>] [--check-shared <folder-name>]',
        '',
        'Options:',
        '  --env <file>            Validate Postman environment template and include its keys in variable checks',
        '  --check-shared <name>   Ensure the named setup folder, collection scripts, and auth match across 2+ collections',
        '  --help, -h              Show this help message'
    ].join('\n'));
}

function parseArgs(argv) {
    const opts = { targets: [], envFile: null, sharedFolder: null, help: false };
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--help' || arg === '-h') {
            opts.help = true;
        } else if (arg === '--env') {
            if (!argv[i + 1] || argv[i + 1].startsWith('-')) {
                throw new Error('Option --env requires a file path');
            }
            opts.envFile = argv[++i];
        } else if (arg === '--check-shared') {
            if (!argv[i + 1] || argv[i + 1].startsWith('-')) {
                throw new Error('Option --check-shared requires a folder name');
            }
            opts.sharedFolder = argv[++i];
        } else if (arg.startsWith('-')) {
            throw new Error('Unknown option: ' + arg);
        } else {
            opts.targets.push(arg);
        }
    }
    return opts;
}

function isSensitiveKey(key) {
    return SENSITIVE_KEY_RE.test(key) && !NON_SECRET_SUFFIX_RE.test(key);
}

function getRawUrl(req) {
    if (!req || !req.url) { return ''; }
    if (typeof req.url === 'string') { return req.url.trim(); }
    if (typeof req.url.raw === 'string') { return req.url.raw.trim(); }
    return '';
}

function getDescriptionText(req) {
    if (!req || !req.description) { return ''; }
    if (typeof req.description === 'string') { return req.description.trim(); }
    if (typeof req.description === 'object' && typeof req.description.content === 'string') {
        return req.description.content.trim();
    }
    return '';
}

function collectItems(items, trail, requests, folders) {
    for (const entry of items || []) {
        if (!entry || typeof entry !== 'object') { continue; }
        const currentTrail = trail.concat(entry.name || '<unnamed>');
        if (Array.isArray(entry.item)) {
            folders.push({ path: currentTrail.join(' / '), item: entry });
            collectItems(entry.item, currentTrail, requests, folders);
        } else {
            requests.push({ path: currentTrail.join(' / '), name: entry.name || '', item: entry });
        }
    }
}

function collectScripts(collection) {
    const scripts = [];
    const pushEvents = (owner, events, scope) => {
        for (const ev of events || []) {
            if (ev && ev.script && Array.isArray(ev.script.exec)) {
                scripts.push({
                    owner: owner,
                    scope: scope,
                    listen: ev.listen || 'unknown',
                    source: ev.script.exec.join('\n')
                });
            }
        }
    };
    pushEvents('collection', collection.event, 'collection');
    const walk = (items, trail) => {
        for (const entry of items || []) {
            if (!entry || typeof entry !== 'object') { continue; }
            const owner = trail.concat(entry.name || '<unnamed>').join(' / ');
            const scope = Array.isArray(entry.item) ? 'folder' : 'request';
            pushEvents(owner, entry.event, scope);
            if (Array.isArray(entry.item)) {
                walk(entry.item, trail.concat(entry.name || '<unnamed>'));
            }
        }
    };
    walk(collection.item, []);
    return scripts;
}

function stripStringLiterals(code) {
    return code
        .replace(/'(?:\\.|[^'\\])*'/g, "''")
        .replace(/"(?:\\.|[^"\\])*"/g, '""')
        .replace(/`(?:\\.|[^`\\])*`/g, '``');
}

function findSensitiveConsoleLogs(source) {
    const matches = [];
    const callRe = /\bconsole\.(?:log|info|warn|error|debug)\s*\(([^;\n]*)\)/g;
    let match;
    while ((match = callRe.exec(source)) !== null) {
        const args = match[1];
        const getterSensitive = /(?:collectionVariables|environment|variables)\.get\(\s*['"]([^'"]+)['"]\s*\)/g;
        let gMatch;
        let flagged = false;
        while ((gMatch = getterSensitive.exec(args)) !== null) {
            if (isSensitiveKey(gMatch[1])) {
                flagged = true;
                break;
            }
        }
        if (!flagged) {
            const stripped = stripStringLiterals(args);
            if (/\b(password|secret|accessToken|apiKey|authorization)\b/i.test(stripped)) {
                flagged = true;
            }
        }
        if (flagged) {
            matches.push(match[0].trim());
        }
    }
    return matches;
}

function validateEnvFile(envFile) {
    const label = path.basename(envFile);
    const errors = [];
    const envKeys = new Set();

    let raw;
    try {
        raw = fs.readFileSync(envFile, 'utf8');
    } catch (err) {
        return { envKeys, errors: [`[ENV] ${label}: Cannot read file (${err.message})`] };
    }

    let env;
    try {
        env = JSON.parse(raw);
    } catch (err) {
        return { envKeys, errors: [`[ENV] ${label}: Invalid JSON (${err.message})`] };
    }

    if (!env || typeof env.name !== 'string' || !env.name.trim()) {
        errors.push(`[ENV] ${label}: Missing or empty environment "name"`);
    }
    if (!Array.isArray(env.values)) {
        errors.push(`[ENV] ${label}: "values" must be an array`);
        return { envKeys, errors };
    }

    for (const entry of env.values) {
        if (!entry || typeof entry.key !== 'string' || !entry.key.trim()) {
            errors.push(`[ENV] ${label}: Environment entry missing "key"`);
            continue;
        }
        const key = entry.key.trim();
        const val = entry.value === undefined || entry.value === null ? '' : String(entry.value);
        envKeys.add(key);

        if (isSensitiveKey(key)) {
            if (entry.type !== 'secret') {
                errors.push(`[ENV] ${label}: Sensitive variable "${key}" must have "type": "secret"`);
            }
            if (val !== '' && !VAULT_REF_RE.test(val)) {
                errors.push(`[ENV] ${label}: Sensitive variable "${key}" must be empty or use {{vault:...}}`);
            }
        }

        if (JWT_RE.test(val) || CLOUD_KEY_RE.test(val)) {
            errors.push(`[ENV] ${label}: Potential hardcoded secret/key in "${key}"`);
        }
    }

    return { envKeys, errors };
}

function validateCollection(file, envKeys) {
    const label = path.basename(file);
    const errors = [];

    let raw;
    try {
        raw = fs.readFileSync(file, 'utf8');
    } catch (err) {
        return { errors: [`[SCHEMA] ${label}: Cannot read file (${err.message})`], collection: null, stats: null };
    }

    let collection;
    try {
        collection = JSON.parse(raw);
    } catch (err) {
        return { errors: [`[SCHEMA] ${label}: Invalid JSON (${err.message})`], collection: null, stats: null };
    }

    if (!collection || typeof collection !== 'object' || !collection.info) {
        errors.push(`[SCHEMA] ${label}: Missing "info" object`);
        return { errors, collection: null, stats: null };
    }

    if (typeof collection.info.name !== 'string' || !collection.info.name.trim()) {
        errors.push(`[SCHEMA] ${label}: Missing or empty "info.name"`);
    }
    if (collection.info.schema !== SCHEMA_V2_1) {
        errors.push(`[SCHEMA] ${label}: "info.schema" must equal "${SCHEMA_V2_1}"`);
    }
    if (!Array.isArray(collection.item) || collection.item.length === 0) {
        errors.push(`[SCHEMA] ${label}: "item" must be a non-empty array`);
    }

    if (Object.prototype.hasOwnProperty.call(collection.info, '_exporter_id')) {
        errors.push(`[HYGIENE] ${label}: Remove personal "info._exporter_id" metadata`);
    }

    const requests = [];
    const folders = [];
    collectItems(collection.item || [], [], requests, folders);

    for (const folder of folders) {
        if (folder.item.item.length === 0) {
            errors.push(`[HYGIENE] ${label}: Empty folder "${folder.path}"`);
        }
    }

    const collectionAuthType = collection.auth && collection.auth.type ? collection.auth.type : 'noauth';
    const seenNames = new Set();

    for (const reqEntry of requests) {
        const req = reqEntry.item.request;
        if (!reqEntry.name.trim()) {
            errors.push(`[HYGIENE] ${label}: Request with empty name at "${reqEntry.path}"`);
        } else if (seenNames.has(reqEntry.name)) {
            errors.push(`[HYGIENE] ${label}: Duplicate request name "${reqEntry.name}"`);
        } else {
            seenNames.add(reqEntry.name);
        }

        if (!req || typeof req !== 'object') {
            errors.push(`[SCHEMA] ${label}: Missing "request" object at "${reqEntry.path}"`);
            continue;
        }

        const method = typeof req.method === 'string' ? req.method.toUpperCase() : '';
        if (!VALID_METHODS.has(method)) {
            errors.push(`[SCHEMA] ${label}: Invalid HTTP method "${req.method || ''}" at "${reqEntry.path}"`);
        }

        const rawUrl = getRawUrl(req);
        if (!rawUrl) {
            errors.push(`[SCHEMA] ${label}: Missing URL at "${reqEntry.path}"`);
        }

        if (!getDescriptionText(req)) {
            errors.push(`[HYGIENE] ${label}: Missing request description at "${reqEntry.path}"`);
        }

        if (collectionAuthType !== 'noauth' && AUTH_PATH_RE.test(rawUrl)) {
            const reqAuthType = req.auth && req.auth.type ? req.auth.type : '';
            if (reqAuthType !== 'noauth') {
                errors.push(`[SECURITY] ${label}: Auth endpoint "${reqEntry.path}" must explicitly set "auth.type": "noauth"`);
            }
        }

        const testEvents = (reqEntry.item.event || []).filter((ev) => ev && ev.listen === 'test' && ev.script && Array.isArray(ev.script.exec));
        const joinedTest = testEvents.map((ev) => ev.script.exec.join('\n')).join('\n');
        if (!/\bpm\.test\s*\(/.test(joinedTest)) {
            errors.push(`[HYGIENE] ${label}: Request "${reqEntry.path}" must contain at least one pm.test(...) assertion`);
        }
    }

    const scripts = collectScripts(collection);
    let hasAjvOrSchemaAnywhere = false;
    let hasSharedTestSchemaValidation = false;

    for (const entry of scripts) {
        const src = entry.source;
        try {
            new Function(src);
        } catch (err) {
            errors.push(`[SYNTAX] ${label}: Script syntax error in "${entry.owner}" (${entry.listen}): ${err.message}`);
        }

        if (/\bpm\.globals\.set\s*\(/.test(src)) {
            errors.push(`[SECURITY] ${label}: Forbidden "pm.globals.set" in "${entry.owner}"`);
        }
        if (/\beval\s*\(/.test(src)) {
            errors.push(`[SECURITY] ${label}: Forbidden "eval(" in "${entry.owner}"`);
        }
        for (const badLog of findSensitiveConsoleLogs(src)) {
            errors.push(`[SECURITY] ${label}: Sensitive value logged in "${entry.owner}": ${badLog}`);
        }

        if (/\bpostman\.setNextRequest\s*\(/.test(src)) {
            errors.push(`[QUALITY] ${label}: Deprecated "postman.setNextRequest" in "${entry.owner}"; use "pm.execution.setNextRequest"`);
        }
        if (/\btests\s*\[/.test(src)) {
            errors.push(`[QUALITY] ${label}: Deprecated "tests[...]" syntax in "${entry.owner}"; use "pm.test(...)"`);
        }
        if (/\btv4\b/.test(src)) {
            errors.push(`[QUALITY] ${label}: Deprecated "tv4" validator in "${entry.owner}"; use Ajv or pm.response.to.have.jsonSchema`);
        }
        if (/\bresponseCode\b/.test(src) || /\bresponseBody\b/.test(src)) {
            errors.push(`[QUALITY] ${label}: Deprecated global "responseCode"/"responseBody" in "${entry.owner}"; use "pm.response"`);
        }
        if (/\bset(?:Timeout|Interval)\s*\(/.test(src)) {
            errors.push(`[QUALITY] ${label}: Forbidden "setTimeout"/"setInterval" in "${entry.owner}"; use bounded polling or runner --delay-request`);
        }

        const nextReqMatches = src.match(/pm\.execution\.setNextRequest\s*\(\s*([^)]+)\s*\)/g) || [];
        for (const call of nextReqMatches) {
            const inner = call.replace(/^pm\.execution\.setNextRequest\s*\(\s*/, '').replace(/\s*\)$/, '').trim();
            if (inner !== 'null' && (inner === 'pm.info.requestName' || /poll|retry|attempt/i.test(src))) {
                if (!/(maxAttempt|maxRetries|maxPolls|attempt\s*<|retries\s*<)/i.test(src)) {
                    errors.push(`[QUALITY] ${label}: Unbounded polling loop in "${entry.owner}" (missing maxAttempts guard)`);
                }
            }
        }

        if (entry.listen === 'test') {
            const usesAjv = /(require\(\s*['"]ajv['"]\s*\)|\.to\.have\.jsonSchema\s*\()/.test(src);
            if (usesAjv) {
                hasAjvOrSchemaAnywhere = true;
                if (entry.scope === 'collection' || entry.scope === 'folder') {
                    hasSharedTestSchemaValidation = true;
                }
            }
            if (entry.scope === 'request' && /\bpm\.response\.json\s*\(/.test(src)) {
                const validatesSchema = /(ajv\.(?:validate|compile)|\.to\.have\.jsonSchema\s*\(|validateSchema\s*\()/.test(src);
                if (!validatesSchema && !hasSharedTestSchemaValidation) {
                    errors.push(`[CONTRACT] ${label}: Request "${entry.owner}" parses JSON without Ajv/JSON Schema validation`);
                }
            }
        }
    }

    if (!hasAjvOrSchemaAnywhere) {
        errors.push(`[CONTRACT] ${label}: Collection must include Ajv or pm.response.to.have.jsonSchema(...) contract validation`);
    }

    if (JWT_RE.test(raw)) {
        errors.push(`[SECURITY] ${label}: Hardcoded JWT detected in collection`);
    }
    if (HARDCODED_BEARER_RE.test(raw)) {
        errors.push(`[SECURITY] ${label}: Hardcoded Bearer token detected in collection`);
    }
    if (CLOUD_KEY_RE.test(raw)) {
        errors.push(`[SECURITY] ${label}: Hardcoded API/cloud key detected in collection`);
    }

    const definedVars = new Set(envKeys);
    for (const v of collection.variable || []) {
        if (!v || typeof v.key !== 'string' || !v.key.trim()) { continue; }
        const key = v.key.trim();
        const val = v.value === undefined || v.value === null ? '' : String(v.value);
        definedVars.add(key);
        if (isSensitiveKey(key) && val !== '' && !VAULT_REF_RE.test(val)) {
            errors.push(`[SECURITY] ${label}: Sensitive collection variable "${key}" must be empty or use {{vault:...}}`);
        }
    }

    const setterRe = /pm\.(?:collectionVariables|variables|environment)\.set\(\s*(['"`])([^'"`$\n]+)\1/g;
    for (const entry of scripts) {
        let sMatch;
        while ((sMatch = setterRe.exec(entry.source)) !== null) {
            definedVars.add(sMatch[2]);
        }
        setterRe.lastIndex = 0;
    }

    const refRe = /\{\{([^}]+)\}\}/g;
    const undefinedVars = new Set();
    let rMatch;
    while ((rMatch = refRe.exec(raw)) !== null) {
        const name = rMatch[1].trim();
        if (!name || name.startsWith('$') || name.startsWith('vault:')) { continue; }
        if (!definedVars.has(name)) {
            undefinedVars.add(name);
        }
    }
    for (const name of Array.from(undefinedVars).sort()) {
        errors.push(`[VARIABLES] ${label}: Undefined variable "{{${name}}}"`);
    }

    return {
        errors,
        collection,
        stats: { requests: requests.length, scripts: scripts.length }
    };
}

function sharedParts(collection, folderName) {
    const setupFolder = (collection.item || []).find((it) => it && it.name === folderName) || null;
    return {
        folder: JSON.stringify(setupFolder),
        events: JSON.stringify(collection.event || null),
        auth: JSON.stringify(collection.auth || null)
    };
}

function checkSharedDrift(entries, folderName) {
    const errors = [];
    if (entries.length < 2) { return errors; }
    const base = entries[0];
    const baseParts = sharedParts(base.collection, folderName);
    const baseLabel = path.basename(base.file);

    for (const entry of entries.slice(1)) {
        const curLabel = path.basename(entry.file);
        const curParts = sharedParts(entry.collection, folderName);
        if (curParts.folder !== baseParts.folder) {
            errors.push(`[DRIFT] ${curLabel}: Folder "${folderName}" differs from ${baseLabel}`);
        }
        if (curParts.events !== baseParts.events) {
            errors.push(`[DRIFT] ${curLabel}: Collection-level events differ from ${baseLabel}`);
        }
        if (curParts.auth !== baseParts.auth) {
            errors.push(`[DRIFT] ${curLabel}: Collection-level auth differs from ${baseLabel}`);
        }
    }
    return errors;
}

function resolveTargets(targets) {
    const files = [];
    const errors = [];
    for (const target of targets) {
        const resolved = path.resolve(process.cwd(), target);
        if (!fs.existsSync(resolved)) {
            errors.push(`[SCHEMA] ${target}: Path does not exist`);
            continue;
        }
        const stat = fs.statSync(resolved);
        if (stat.isDirectory()) {
            const dirFiles = fs.readdirSync(resolved)
                .filter((name) => name.endsWith('.postman_collection.json'))
                .sort()
                .map((name) => path.join(resolved, name));
            if (dirFiles.length === 0) {
                errors.push(`[SCHEMA] ${target}: No *.postman_collection.json files found in directory`);
            } else {
                files.push(...dirFiles);
            }
        } else {
            files.push(resolved);
        }
    }
    return { files, errors };
}

function main() {
    let opts;
    try {
        opts = parseArgs(process.argv.slice(2));
    } catch (err) {
        console.error(err.message);
        process.exit(1);
    }

    if (opts.help) {
        printHelp();
        process.exit(0);
    }

    if (opts.targets.length === 0) {
        console.error('Error: At least one collection file or directory is required.');
        printHelp();
        process.exit(1);
    }

    const allErrors = [];
    let envKeys = new Set();

    if (opts.envFile) {
        const envPath = path.resolve(process.cwd(), opts.envFile);
        const envResult = validateEnvFile(envPath);
        envKeys = envResult.envKeys;
        allErrors.push(...envResult.errors);
    }

    const resolved = resolveTargets(opts.targets);
    allErrors.push(...resolved.errors);

    const parsedCollections = [];
    for (const file of resolved.files) {
        const result = validateCollection(file, envKeys);
        allErrors.push(...result.errors);
        if (result.collection) {
            parsedCollections.push({ file, collection: result.collection });
        }
        const statText = result.stats
            ? `${result.stats.requests} request(s), ${result.stats.scripts} script(s)`
            : 'unparseable';
        console.log(`${path.basename(file)}: ${statText}, ${result.errors.length} issue(s)`);
    }

    if (opts.sharedFolder && parsedCollections.length > 1) {
        const driftErrors = checkSharedDrift(parsedCollections, opts.sharedFolder);
        allErrors.push(...driftErrors);
    }

    if (allErrors.length > 0) {
        console.error('\nValidation issues:');
        for (const err of allErrors) {
            console.error('  ' + err);
        }
        process.exit(1);
    }

    console.log('\nValidation passed with 0 issue(s).');
    process.exit(0);
}

main();
