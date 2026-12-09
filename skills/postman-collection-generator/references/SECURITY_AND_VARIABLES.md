# Security, Secret Hygiene & Variable Scoping

Postman collections committed to Git repositories must contain **zero** credentials, PII, internal exporter IDs, or hardcoded bearer tokens.

---

## 1. Variable Scope Discipline

| Scope | Allowed Usage | Forbidden Usage |
|-------|---------------|-----------------|
| **Environment (`*.postman_environment.template.json`)** | Host URLs, test user identifiers, credentials, API keys | Populated secret values in committed templates |
| **Collection (`collection.variable`)** | Service path suffixes, `runId`, SLA thresholds, `schema_*` JSON strings, runtime IDs cleared in teardown | Hardcoded passwords, raw API keys, live JWTs |
| **Local (`pm.variables.set`)** | Per-request ephemeral computed values | Cross-request state expected in later folders |
| **Global (`pm.globals`)** | **Forbidden** — leaks across unrelated workspaces and collections | Any `pm.globals.set(...)` call |

---

## 2. Secret Protection Rules

1. **Environment Templates Only:** Commit `*.postman_environment.template.json` with empty values (`""`) or Postman Vault references (`{{vault:api_password}}`). Mark every sensitive key (`*token*`, `*password*`, `*secret*`, `*apiKey*`, `*credential*`) with `"type": "secret"`.
2. **Collection Variables:** Sensitive runtime variables (`accessToken`) must be initialized to `""` in `collection.variable`, populated dynamically at runtime, and cleared via `pm.collectionVariables.unset('accessToken')` in `99 Teardown`.
3. **Auth Endpoint Override:** When collection-level auth is `bearer` (or `apikey` / `oauth2`), login and token endpoints (`/login`, `/authenticate`, `/auth/token`, `/oauth/token`) **must** set `"auth": { "type": "noauth" }` explicitly so expired tokens are not sent to login endpoints.
4. **No Console Secret Leaks:** Never pass tokens, passwords, or secrets to `console.log`, `console.warn`, or `console.error`. Log only HTTP status codes or non-sensitive error messages.
5. **No Personal/Internal Metadata:** Strip `info._exporter_id`, real email domains, real phone numbers, and internal organization identifiers before saving any `.postman_collection.json`.

---

## 3. Fail-Fast Environment Check (`00 Setup`)

Validate all required environment variables in the `prerequest` script of `SETUP-01` **before** sending the first HTTP request:

```javascript
const required = ['apiHost', 'apiUsername', 'apiPassword'];
const missing = required.filter(function (key) {
    const val = pm.variables.get(key);
    return val === undefined || val === null || String(val).trim() === '';
});
if (missing.length > 0) {
    pm.execution.skipRequest();
    throw new Error('Missing required environment variables: ' + missing.join(', '));
}
pm.collectionVariables.set('runId', String(Date.now()));
pm.collectionVariables.set('pollAttempt', '0');
```

---

## 4. Resilient Token Refresh (Collection Pre-Request)

When a suite can run longer than token TTL, implement a collection-level `prerequest` refresh with explicit HTTP status and JSON parse guards:

```javascript
const issuedAt = Number(pm.collectionVariables.get('tokenIssuedAt') || 0);
const maxAgeMs = 50 * 60 * 1000;
const isSetup = pm.info.requestName.indexOf('SETUP-') === 0;

if (!isSetup && issuedAt > 0 && Date.now() - issuedAt > maxAgeMs) {
    const authUrl = pm.variables.replaceIn('{{authUrl}}');
    pm.sendRequest({
        url: authUrl + '/api/v1/auth/login',
        method: 'POST',
        header: { 'Content-Type': 'application/json' },
        body: {
            mode: 'raw',
            raw: JSON.stringify({
                username: pm.variables.get('apiUsername'),
                password: pm.variables.get('apiPassword')
            })
        }
    }, function (err, res) {
        if (err || !res || res.code !== 200) {
            console.error('Auth refresh failed with status: ' + (res ? res.code : 'network_error'));
            return;
        }
        try {
            const data = res.json();
            if (data && data.accessToken) {
                pm.collectionVariables.set('accessToken', data.accessToken);
                pm.collectionVariables.set('tokenIssuedAt', String(Date.now()));
            }
        } catch (parseErr) {
            console.error('Auth refresh JSON parse failed: ' + parseErr.message);
        }
    });
}
```

If the API uses multi-tenant context switching after login, chain the context-switch `pm.sendRequest` inside the `res.code === 200` branch and **always** update `accessToken` and `tokenIssuedAt` from the final switched response as well.
