# Async Chaining, Test Isolation & Large Collection Authoring

API test suites fail in CI when requests share mutable test data, sleep blindly with `setTimeout`, or lock every folder behind fragile cross-folder setup.

---

## 1. Deterministic Test Isolation

1. **Per-Run Correlation (`runId`):** Generate `runId` once in `00 Setup` (`String(Date.now())` or `YYYYMMDDHHmmss`) and embed `{{runId}}` into every created payload (`correlationId`, `externalRef`, display names) so parallel or repeated runs never collide.
2. **Precondition Reset (`PRE` → `Action` → `Verify`):** When testing stateful transitions (such as `DISABLED -> ENABLED` notifications or idempotency toggles), explicitly reset state in a `PRE` request before executing the main `Action` request.
3. **Never Mutate Live Shared Fixtures:** Create dedicated test resources (or isolated test templates) and restore or delete them in `99 Teardown`.
4. **Idempotent `99 Teardown`:** Accept `204` or `404` on cleanup `DELETE` calls and `unset` every runtime collection variable (`createdOrderId`, `pollAttempt`, `accessToken`, `tokenIssuedAt`).

---

## 2. Modern Execution Control & Bounded Polling

- **Use `pm.execution.setNextRequest(...)`:** Never use deprecated `postman.setNextRequest(...)`.
- **Ban `setTimeout` / `setInterval`:** Artificial JS sleeps block the sandbox and waste CI minutes. Use runner-level `--delay-request <ms>` (Newman/Postman CLI) or bounded status polling.
- **Mandatory Loop Bound (`pollMaxAttempts`):** Every polling loop must increment `pollAttempt`, compare against `pollMaxAttempts`, reset `pollAttempt` to `0` on exit, and terminate cleanly on fatal errors via `pm.execution.setNextRequest(null)`:

```javascript
const attempt = Number(pm.collectionVariables.get('pollAttempt') || 0);
const maxAttempts = Number(pm.collectionVariables.get('pollMaxAttempts') || 10);
let body = {};
try { body = pm.response.json(); } catch (e) { body = {}; }

const isReady = pm.response.code === 200 && body.status === 'COMPLETED';
if (!isReady && attempt < maxAttempts) {
    pm.collectionVariables.set('pollAttempt', String(attempt + 1));
    pm.execution.setNextRequest(pm.info.requestName);
} else {
    pm.collectionVariables.set('pollAttempt', '0');
    pm.test('Async job completed within maxAttempts', function () {
        pm.expect(pm.response.code).to.eql(200);
        pm.expect(body.status).to.eql('COMPLETED');
    });
    const Ajv = require('ajv');
    const ajv = new Ajv({ allErrors: true, verbose: true });
    const schema = JSON.parse(pm.collectionVariables.get('schema_job_response'));
    pm.test('Job response matches JSON Schema', function () {
        pm.expect(ajv.validate(schema, body), ajv.errorsText()).to.be.true;
    });
}
```

---

## 3. Folder Design & Smoke Independence

- **Standard Folder Skeleton:**
  - `00 Setup` — Environment fail-fast check, `runId`, auth token.
  - `01 Smoke` (optional) — Fast, self-contained health and critical-path checks runnable with `--folder "01 Smoke"`.
  - `02..98 Feature / Domain Folders` — Positive, negative, edge, and permission flows; minimize cross-folder dependencies so individual feature folders can run after `00 Setup`.
  - `99 Teardown` — Idempotent cleanup and variable `unset`.
- **Zero Empty Folders:** Never leave placeholder empty folders for manual tests. Document manual-only verifications in `PLAN.md` under **Automated vs. Manual Scope**.

---

## 4. Programmatic Authoring (>25 Requests)

Hand-editing 1,000+ line Postman JSON files creates syntax errors, duplicate request names, and setup drift across split collections:

1. For suites with **>25 requests** or **2+ split collections** sharing `00 Setup`, write a temporary Node.js builder script (for example, `build-collections.mjs` inside a temporary build folder) to generate deterministic JSON with shared helpers, request descriptions, and identical `00 Setup` / `auth` / `event` blocks.
2. Validate all generated collections together using `--check-shared "00 Setup"` to guarantee zero drift.
3. Remove temporary builder scripts once generation and validation pass (unless the user explicitly asks to keep a generator script in the repository).
