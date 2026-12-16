# Companion Database Script Standards

Rules and conventions for generating optional external database scripts alongside a Technical Design Document (TDD) and referencing them safely inside documentation.

---

## 1. Output Location & Naming Convention

Write all generated database scripts under `<workspace_root>/ai/<KEY>/sql/`, where `<KEY>` is the Jira/GitHub issue key (e.g., `PAY-102`) or the feature slug (e.g., `payment-retry`) when untracked.

| File | Purpose | When Generated |
|------|---------|----------------|
| `<KEY>.ddl` | Schema changes (`CREATE`, `ALTER`, `DROP`, `INDEX`) | Only when schema (DDL) changes exist |
| `<KEY>.dml` | Data changes (`INSERT`, `UPDATE`, `DELETE`, backfill) | Only when data (DML) changes exist |
| `<KEY>_rollback.ddl` | Reverts `<KEY>.ddl` changes | Mandatory whenever `<KEY>.ddl` is generated |
| `<KEY>_rollback.dml` | Reverts `<KEY>.dml` changes | Mandatory whenever `<KEY>.dml` is generated |
| `<KEY>_pre_check.sql` | Read-only pre-flight verification before rollout | Whenever any DDL/DML script is generated |
| `<KEY>_post_check.sql` | Read-only post-rollout verification | Whenever any DDL/DML script is generated |

---

## 2. Generation & Execution Order Rules

1. **No DB Changes, No Scripts:** If the TDD introduces no database schema or data changes, generate zero files under `sql/`.
2. **Zero Empty Files:** Generate only the script types actually needed. For example, if only data updates (`DML`) are required, omit `<KEY>.ddl` and `<KEY>_rollback.ddl`.
3. **Mandatory Rollback Pairs:** Never generate `<KEY>.ddl` or `<KEY>.dml` without its matching `<KEY>_rollback.ddl` or `<KEY>_rollback.dml` script.
4. **Canonical Execution Order:**
   * **Forward (Rollout):** `<KEY>_pre_check.sql` → `<KEY>.ddl` → `<KEY>.dml` → `<KEY>_post_check.sql`
   * **Rollback:** `<KEY>_rollback.dml` → `<KEY>_rollback.ddl` → post-rollback verification

---

## 3. SQL Quality & Safety Standards

* **Confirm Target Dialect:** Verify the target SQL dialect (PostgreSQL, Oracle, MySQL, MSSQL) from the repository migrations/config or ask the user before writing dialect-specific syntax; never guess silently.
* **Idempotent Guards:** Use dialect-appropriate guards (`IF NOT EXISTS`, `IF EXISTS`, or conditional checks) where supported so partial re-runs fail safely.
* **Read-Only Check Scripts:** `<KEY>_pre_check.sql` and `<KEY>_post_check.sql` must contain strictly read-only `SELECT` queries verifying preconditions (missing columns/tables, unexpected duplicates, baseline row counts) and post-migration state (created indexes, updated counts, zero orphaned rows). Never mutate data inside check scripts.
* **Large-Table & Concurrency Safety:** Align with Phase 2 scale analysis — use non-blocking/online DDL where supported (e.g., `CREATE INDEX CONCURRENTLY`) and batch large DML backfills to avoid long table locks.
* **Hygiene:** Never include hardcoded credentials, environment-specific passwords, or private/internal organization names.

---

## 4. In-Document Reference Boundary

By default, **do not** refer to external script filenames or paths inside the TDD narrative — describe the schema, backfill, and verification steps conceptually instead.

| Allowed Inside TDD | Forbidden Inside TDD |
|--------------------|----------------------|
| Conceptual description of schema, backfill, and verification steps | Local workspace paths (e.g., `ai/PAY-102/sql/PAY-102.ddl`) |
| Bare DDL/DML and rollback filenames **only** in §9 Rollout/Rollback when execution ordering genuinely requires clarity (e.g., `PAY-102.ddl` before `PAY-102.dml`, rollback with `PAY-102_rollback.dml` then `PAY-102_rollback.ddl`) | Markdown links to script files (`[script](...)`) |
| — | Check script filenames (`*_pre_check.sql`, `*_post_check.sql`) anywhere in the TDD |
