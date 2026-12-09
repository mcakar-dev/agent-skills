# Regression Promotion & Multi-Profile Execution

Feature collections verify a single ticket or PR in depth, whereas living domain regression collections protect existing behavior across releases without duplicating setup or schemas.

---

## 1. Two File Types, Three Execution Profiles

| Need | Artifact | How It Runs |
|------|----------|-------------|
| **1. Feature / Delta Verification** | `<workspace_root>/ai/<ISSUE_KEY>/postman/<Feature>.postman_collection.json` | Run in full during development & UAT; archived once the ticket is approved |
| **2. PR Fast Smoke (1–2 min)** | `tests/postman/<domain>/<Domain> - Regression.postman_collection.json` (**single file**) | Run `--folder "00 Setup" --folder "01 Smoke" --folder "99 Teardown"` on every PR |
| **3. Nightly / Pre-Prod Full** | **Same file** (`<Domain> - Regression.postman_collection.json`) | Run the full collection (`00 Setup` → `01 Smoke` → `02..98` → `99 Teardown`) |

> **Never maintain two separate `.postman_collection.json` files for Smoke vs. Full Regression of the same domain.** Duplicating collections copies `00 Setup`, `auth`, and `schema_*` contracts across files and causes silent drift. Use one domain regression collection and select profiles with `--folder`.

---

## 2. Selective Promotion Matrix (Test Pyramid Filter)

When a feature collection is approved, promote only **1–4 durable scenarios** into the domain regression collection:

| Promote to Regression | Do NOT Promote (Keep in Unit/Integration Tests or Feature Archive) |
|-----------------------|----------------------------------------------------------------------|
| New or changed endpoint happy path + strict Ajv JSON Schema contract | Exhaustive single-field permutations (`null`, blank, max-length, regex matrix) |
| High-risk business invariants (auth, tenant isolation, backward compatibility, cross-service routing) | One-off data migrations or temporary rename transitions |
| 1 targeted regression request reproducing a fixed production or UAT bug | Non-deterministic third-party provider failure simulations |

---

## 3. `01 Smoke` Strict Budget Gate

Keep PR feedback loops under **2 minutes** by gating what enters `01 Smoke`:

- **Eligible for `01 Smoke`:** Only a brand-new core endpoint or critical happy path that executes **synchronously and fast** (zero multi-attempt async polling).
- **Budget Cap:** Target **10–15 fast requests max** per domain inside `01 Smoke`. If adding a request would exceed the cap, either replace an obsolete smoke step or place it in `02..98 Regression`.
- **Eligible for `02..98 Regression`:** Business rule variations, negative/permission checks (`401`/`403`/`409`), backward-compatibility checks, async polling flows, and bug-fix repro tests.

---

## 4. Safe Merge, Update & Pruning Protocol

Follow this sequence in **Promote / Regression Mode**:

1. **Read Existing Targets First:** Inspect the target `<Domain> - Regression.postman_collection.json`, its `*.postman_environment.template.json`, and its `PLAN.md`. Never overwrite manual edits blindly.
2. **Sync Changed Contracts:** If the approved feature altered an existing payload or error shape, update the corresponding `schema_*` collection variables and assertions in both `01 Smoke` and `02..98 Regression`.
3. **Merge Selected Scenarios:**
   - Place eligible fast critical-path tests in `01 Smoke` and remaining durable scenarios in `02..98 Regression`.
   - Ensure unique request names, `runId` correlation on created resources, and matching cleanup in `99 Teardown`.
   - Add any new non-secret/secret keys to `*.postman_environment.template.json` (with `"type": "secret"` and empty/`{{vault:...}}` values).
4. **Prune Obsolete Tests:** Remove tests for deleted or retired endpoints/fields in the same update so the regression suite stays fast and green.
5. **Update `PLAN.md`:** Record the promoted scenario IDs, updated schemas, and any pruned requests.
6. **Validate:** Run `validate-collection.sh` with `--env` (and `--check-shared "00 Setup"` when multiple collections coexist in `tests/postman/<domain>/`).
