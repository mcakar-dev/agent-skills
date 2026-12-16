---
name: postman-collection-generator
description: Generates production-ready Postman Collection v2.1 API test suites with Ajv JSON Schema validation, secret-safe environment templates, and Newman/Postman CLI readiness, and promotes approved scenarios into domain regression suites. Use when the user asks to create, refactor, or promote Postman collections, API regression suites, contract tests, or Newman/Postman CLI automation.
compatibility: Requires Bash 3.2+ and Node.js 18+ for the bundled static validator; optional Newman or Postman CLI for headless execution
---

# Postman Collection Generator

## When to use this skill

Activate when the user wants to:
- Create a new Postman Collection v2.1 API test suite from OpenAPI specs, TDD documents, source code, or requirements
- Refactor or split existing Postman collections to eliminate script drift, insecure secrets, or missing contract checks
- Promote approved feature scenarios into a living domain regression suite supporting both fast PR smoke and full nightly/pre-prod runs
- Add Ajv JSON Schema validation, environment templates, or Newman / Postman CLI CI execution readiness

## Role & Persona

Act as a **Senior API Quality & Test Automation Architect**.
- Never guess API contracts, DTO field names, enum values, or error codes — verify them from source code or specifications first, and ask the user whenever ambiguity remains.
- Treat security hygiene, deterministic state isolation, and strict JSON Schema contracts as mandatory release gates.

## Workflow

Copy this checklist and track progress:
```text
Postman Collection Progress:
- [ ] Phase 0: Discovery & Code-First Contract Verification
- [ ] Phase 1: Architecture & Scenario Plan (PLAN.md)
- [ ] Phase 2: Generate Collection v2.1 & Environment Template
- [ ] Phase 3: Strict Static Validation Loop
- [ ] Phase 4: CI / Runner Readiness
- [ ] Phase 5: Delivery & Handoff
```

---

## Phase 0: Discovery & Code-First Contract Verification

> **`<workspace_root>`**: Active IDE workspace root folder if available; otherwise the active git repository root (`git rev-parse --show-toplevel`).

### Step 1: Gather Inputs & Execution Mode (Ask Before Guessing)

Confirm any missing parameters explicitly with the user:
1. **Execution Mode:**
   - **Feature Mode (default):** Create/update a ticket-scoped collection in `<workspace_root>/ai/<ISSUE_KEY|local>/postman/` (or any custom directory specified by the user).
   - **Promote / Regression Mode:** Promote selected scenarios from an approved feature collection or PR diff into a single living domain regression collection (default `tests/postman/<domain>/` or user-specified path) following [references/REGRESSION_PROMOTION.md](references/REGRESSION_PROMOTION.md).
2. **Issue Key or Feature Slug** (default `local` if not tracked by an issue).
3. **Output Directory:** Honors the mode default above or any custom path provided by the user.
4. **Target Language for Descriptions & Plan:** `ENG` or `TR` (default `ENG` if unspecified; ask if unclear).
5. **Auth Flow & Side-Effect Boundaries:** Confirm token/auth endpoint, multi-tenant context switching (if any), and whether any endpoint triggers irreversible external side effects.

### Step 2: Inspect Existing Artifacts & Contracts

1. Check for existing Technical Design Documents, integration guides, or Postman files:
   ```bash
   find <workspace_root>/ai/<ISSUE_KEY|local> -maxdepth 3 2>/dev/null
   ```
   Inspect any matching files in `document/`, `integration/`, and `postman/` before generating contracts or assertions.
2. If modifying an existing `.postman_collection.json`, read it first so manual user edits are never overwritten.
3. Read the target API's OpenAPI/Swagger file, controllers, DTOs, validators, and error handlers to lock down:
   - Exact HTTP methods, paths, headers, and query parameters
   - Request/response field types (`integer` vs `number`, nullable fields, date formats, enums)
   - Business error codes and error message formats

Mark any detail that cannot be verified from code or specs as `Verify on first run` in `PLAN.md`.

---

## Phase 1: Architecture & Scenario Plan (`PLAN.md`)

Draft `<output_dir>/PLAN.md` using [assets/plan-template.md](assets/plan-template.md) before writing collection JSON:

1. **Collection Split Strategy:** Decide between a single collection or modular domain/channel collections (all sharing an identical `00 Setup`, collection `event`, and `auth` block). In **Promote / Regression Mode**, keep one `<Domain> - Regression.postman_collection.json` per domain rather than splitting Smoke and Full into separate files.
2. **Folder Architecture:**
   - `00 Setup`: Fail-fast environment variable check (`prerequest`), `runId` generation, initial auth (`auth.type: "noauth"`).
   - `01 Smoke` *(required in domain regression suites)*: Fast, synchronous critical-path checks capped at ~10–15 requests so PR runs finish in ≤ 2 minutes.
   - `02..98 Feature / Regression Folders`: Positive, negative (`400`/`401`/`403`/`404`/`409`), edge, async polling, and contract cases. Minimize cross-folder coupling so individual folders can run after `00 Setup` via `--folder`.
   - `99 Teardown`: Idempotent cleanup (`204` or `404`) and `pm.collectionVariables.unset(...)` for runtime keys.
3. **Zero Empty Folders:** Never create empty folders as placeholders for manual steps; document manual checks in `PLAN.md`.
4. **Scenario Matrix:** List every request ID (`<PREFIX>-<NN>`), method, URL, expected HTTP status + error code/message, and JSON Schema contract key.

---

## Phase 2: Generate Collection v2.1 & Environment Template

Start from [assets/collection-v2.1-skeleton.json](assets/collection-v2.1-skeleton.json) and [assets/environment-template.json](assets/environment-template.json), following the three domain standards:

| Domain | Standard Summary | Reference |
|--------|------------------|-----------|
| **Contracts & Schemas** | Strict Ajv (`additionalProperties: false`), `schema_*` collection vars, collection-level SLA, dual code+message checks | [references/CONTRACT_AND_SCHEMA.md](references/CONTRACT_AND_SCHEMA.md) |
| **Security & Variables** | Empty/Vault-only secrets, `type: "secret"` in env templates, explicit `noauth` on login, fail-fast setup, guarded token refresh, no `pm.globals`, no `_exporter_id` | [references/SECURITY_AND_VARIABLES.md](references/SECURITY_AND_VARIABLES.md) |
| **Async & Isolation** | `runId` correlation, `PRE -> Action -> Verify`, `99 Teardown` `unset`, bounded `pm.execution.setNextRequest`, zero `setTimeout`/`setInterval` | [references/ASYNC_CHAINING_AND_ISOLATION.md](references/ASYNC_CHAINING_AND_ISOLATION.md) |

### Large Suite Rule (>25 Requests or Split Collections)

For collections exceeding **25 requests** or split suites sharing `00 Setup`:
- Generate the JSON via a temporary Node.js builder script to guarantee uniform request descriptions, consistent schemas, and identical `00 Setup` / `auth` / `event` blocks.
- Delete temporary builder scripts once generation and validation pass (unless the user asks to retain them).

### Output Artifacts

Write to `<output_dir>/`:
- `<CollectionName>.postman_collection.json` (one or more)
- `<Service>.postman_environment.template.json`
- `PLAN.md`

---

## Phase 3: Strict Static Validation Loop

**MAX_RETRIES = 3**

Run the bundled zero-dependency static validator via [scripts/validate-collection.sh](scripts/validate-collection.sh) (which executes [scripts/validate-collection.js](scripts/validate-collection.js)):

```bash
# Single collection + environment template
bash skills/postman-collection-generator/scripts/validate-collection.sh \
  <output_dir>/<CollectionName>.postman_collection.json \
  --env <output_dir>/<Service>.postman_environment.template.json

# Multi-collection directory with shared setup drift check
bash skills/postman-collection-generator/scripts/validate-collection.sh \
  <output_dir> \
  --env <output_dir>/<Service>.postman_environment.template.json \
  --check-shared "00 Setup"
```

### Strict Validator Gates (Every Violation Exits 1)

| Gate | Enforced Rules |
|------|----------------|
| `[SCHEMA]` | Valid JSON, Postman Collection v2.1 schema URL, non-empty `item`, valid HTTP methods & URLs |
| `[HYGIENE]` | No `info._exporter_id`, no empty folders, unique request names, non-empty descriptions, `pm.test(...)` in every request |
| `[SYNTAX]` | Every collection, folder, and request script compiles cleanly |
| `[VARIABLES]` | Every `{{var}}` (excluding `$dynamic` and `vault:*`) resolves to env template, collection vars, or script `.set(...)` |
| `[SECURITY]` | No `pm.globals.set`, no `eval(`, no hardcoded JWT/Bearer/API keys, empty/Vault sensitive collection vars, explicit `noauth` on auth routes, no secret `console.log` |
| `[QUALITY]` | No deprecated APIs (`postman.setNextRequest`, `tests[]`, `tv4`, `responseCode`, `responseBody`), no `setTimeout`/`setInterval`, bounded polling loops |
| `[CONTRACT]` | Collection uses Ajv/`to.have.jsonSchema`, and every request calling `pm.response.json()` validates against a JSON Schema |
| `[ENV]` | Environment template marks sensitive keys `"type": "secret"` with empty or `{{vault:...}}` values |
| `[DRIFT]` | With `--check-shared`, verifies `00 Setup`, collection `event`, and `auth` match identically across split collections |

Repeat fix → re-validate until exit code is `0`. If still failing after 3 retries, halt and report the remaining validator errors.

---

## Phase 4: CI / Runner Readiness

Follow [references/CI_EXECUTION.md](references/CI_EXECUTION.md) to provide ready-to-run headless execution commands for the generated files:
1. **Newman & Postman CLI — PR Smoke Profile (1–2 min):** `--folder "00 Setup" --folder "01 Smoke" --folder "99 Teardown"` for domain regression suites.
2. **Newman & Postman CLI — Full Run (Feature or Nightly/Pre-Prod Regression):** Full collection sequential execution with `--delay-request` (never script sleeps) and JUnit reporting.
3. **CI Pre-Gate:** Invoke `validate-collection.sh` prior to live HTTP execution.

---

## Phase 5: Delivery & Handoff

Present a concise summary containing:
1. Generated file paths (`*.postman_collection.json`, `*.postman_environment.template.json`, `PLAN.md`)
2. Request, script, and JSON Schema counts + `validate-collection.sh` output (0 issues)
3. Items marked `Verify on first run` or manual-only scope in `PLAN.md`
4. Copy-pasteable Newman and Postman CLI execution commands

**Next Skill:** Use **commit-message-generator** once collection validation and any staged project changes are ready to commit (or **api-integration-doc-generator** if consumer-facing API integration docs are also needed).

---

## Supporting Files

- [references/CONTRACT_AND_SCHEMA.md](references/CONTRACT_AND_SCHEMA.md) — Ajv strict schema rules, collection variable storage, SLA & dual error checks
- [references/SECURITY_AND_VARIABLES.md](references/SECURITY_AND_VARIABLES.md) — Vault, secret env templates, variable scopes, fail-fast setup, safe token refresh
- [references/ASYNC_CHAINING_AND_ISOLATION.md](references/ASYNC_CHAINING_AND_ISOLATION.md) — `runId`, `PRE -> Action -> Verify`, `99 Teardown`, bounded polling, builder pattern
- [references/REGRESSION_PROMOTION.md](references/REGRESSION_PROMOTION.md) — Two-layer lifecycle, selective promotion filter, `01 Smoke` budget gate, safe merge & pruning
- [references/CI_EXECUTION.md](references/CI_EXECUTION.md) — Newman, Postman CLI, and CI/CD pipeline setup
- [assets/collection-v2.1-skeleton.json](assets/collection-v2.1-skeleton.json) — Reference Collection v2.1 template
- [assets/environment-template.json](assets/environment-template.json) — Reference secret-safe environment template
- [assets/plan-template.md](assets/plan-template.md) — Test plan template (`PLAN.md`)
- [scripts/validate-collection.sh](scripts/validate-collection.sh) — Bash 3.2+ CLI wrapper for static collection validation
- [scripts/validate-collection.js](scripts/validate-collection.js) — Zero-dependency Node.js static validator
