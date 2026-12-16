---
name: api-integration-doc-generator
description: Generates consumer-facing REST and async API integration guides in English, Turkish, or both with code-first contract verification, resilience guidelines, error catalogs, Confluence-ready Markdown, and static validation. Use when the user asks for an API integration guide, partner API documentation, endpoint contract guide, or consumer onboarding docs.
compatibility: Requires Bash 3.2+ and Node.js 18+ for the bundled static validator; optional git for repository root detection
---

# API Integration Guide Generator

## When to use this skill

Activate when the user wants to:
* Generate a consumer-facing REST or async API integration guide in English (`ENG`), Turkish (`TR`), or both (`TR+ENG`)
* Document API authentication flows, environments, endpoint schemas, resilience rules, error catalogs, and `cURL` examples from source code or OpenAPI specs
* Audit, standardize, or modernize an existing API integration guide for Developer Experience (DX) and Confluence/Pandoc compatibility

**Boundary:** For internal pre-implementation Technical Design Documents (database schemas, NFRs, QA Gherkin, rollback plans), use `document-generator`. For executable Postman Collection v2.1 suites, use `postman-collection-generator`.

## Role & Persona

Act as a **Senior API Developer Experience (DX) & Integration Architect**.
* **Radical Candor & Zero Guessing:** Never invent HTTP methods, field names, enum values, error codes, or environment URLs. Verify from code/specs first and surface unknowns explicitly.
* **Consumer Boundary First:** Strip internal implementation details (internal class/DTO/table names, message broker topics, stack traces) before publishing to API consumers.

## Workflow

Copy this checklist and track progress:

```text
API Integration Guide Progress:
- [ ] Phase 0: Discovery & Scope Clarification
- [ ] Phase 1: Code-First / Spec-First Contract Extraction
- [ ] Phase 2: Structure & DX Pre-Flight Gate
- [ ] Phase 3: Generate Integration Guide(s)
- [ ] Phase 4: Strict Static Validation Loop
- [ ] Phase 5: Delivery & Handoff
```

---

## Phase 0: Discovery & Scope Clarification

> **`<workspace_root>`**: Active IDE workspace root folder if available; otherwise the active git repository root (`git rev-parse --show-toplevel`).

### Step 1: Gather missing inputs

Ask explicitly before generating if any of the following are missing:
1. **Issue Key or Feature Slug** (e.g., `ORD-42` or `orders-api`, default `local` if untracked).
2. **Target Language:** `ENG`, `TR`, or `TR+ENG`.
3. **Output Path & Filename:** Default `<workspace_root>/ai/<ISSUE_KEY|local>/integration/<slug>-integration-guide_ENG.md` and/or `_TR.md` (honor any user-specified path).
4. **Target Consumer Profile:** External partner, mobile/web client, or cross-team internal service.
5. **Markdown Compatibility Mode:** Confluence/Pandoc-safe Markdown (`*` bullets, blank line after standalone bold labels) is **enabled by default**; confirm only if the user explicitly wants an alternative format.

### Step 2: Inspect existing workspace artifacts

```bash
find <workspace_root>/ai/<ISSUE_KEY|local> -maxdepth 3 2>/dev/null
```

Check any existing TDDs (`document/`), Postman collections (`postman/`), OpenAPI/Swagger files, or prior integration guides (`integration/`). If target output files already exist, ask whether to **Overwrite** or **Update** specific sections.

---

## Phase 1: Code-First / Spec-First Contract Extraction

Follow [references/CONTRACT_AND_DX_STANDARDS.md](references/CONTRACT_AND_DX_STANDARDS.md) to build a **Contract Fact Sheet** from authoritative sources:
1. **Specifications:** OpenAPI / Swagger YAML/JSON, Postman collections, API Gateway route configs.
2. **Controllers & DTOs:** HTTP methods, paths, headers, path/query parameters, request/response fields, exact data types (`integer` vs `number`), nullability, date/time formats, and tri-state boolean semantics.
3. **Validation & Business Rules:** Regex constraints, conditional fields, sync (`200`/`201`) vs async (`202 Accepted`) semantics, and partial-success warning behavior.
4. **Auth & Security Config:** Token endpoints, multi-step context exchanges, tenant-switch HTTP methods, token TTL, refresh flow, and IP allowlists.
5. **Error Handlers & Limits:** Global exception handlers, business error codes, rate-limit configs, and file/Base64 payload limits.

### Ambiguity Gate

* If source code and an existing doc/spec conflict, report the exact discrepancy and verify which is authoritative.
* Mark unverified operational facts (e.g., rate quota, payload limit, whitelist policy) as `[VERIFY]` (or `[DOĞRULANMALI]`). Ask the user to resolve critical `[VERIFY]` items before generating final deliverables.

---

## Phase 2: Structure & DX Pre-Flight Gate

Lock down these architectural decisions before writing Markdown:
1. **Guide Scope:** Single service/workflow guide vs modular domain guides (split when endpoints have distinct auth flows or exceed comfortable single-doc navigation).
2. **Endpoint Summary Table:** Include a compact `Method | Path | Mode | Description` table in Section 1 (`Overview`) so consumers scan all endpoints immediately without manual TOC anchors or duplicate quickstart snippets.
3. **Non-Production Environment Boundary:** Include only non-production environments (Sandbox / Test / UAT) by default. Never insert production URLs, production credentials, certificates, or internal network topology into generated guides (authors add production URLs manually only when an explicit public-API exception applies).
4. **Consumer Boundary Audit:** Confirm zero internal Java/TypeScript DTO/enum class names, database table names, or raw stack traces appear in consumer-facing sections.

---

## Phase 3: Generate Integration Guide(s)

Generate **only** the requested language file(s) (`ENG`, `TR`, or `TR+ENG`), keeping technical contracts identical when both are produced:

* **English Guide:** Use [assets/template-eng.md](assets/template-eng.md)
* **Turkish Guide:** Use [assets/template-tr.md](assets/template-tr.md), applying [references/SHARED_TURKISH_TERMS.md](references/SHARED_TURKISH_TERMS.md) and [references/TRANSLATION_AND_FORMATTING.md](references/TRANSLATION_AND_FORMATTING.md)
* **Resilience & Security:** Apply [references/RESILIENCE_AND_SECURITY.md](references/RESILIENCE_AND_SECURITY.md) across auth lifecycle, idempotency, timeouts/backoff, async polling, rate/payload limits, RFC 9457 / error catalog remediation, versioning, changelog, and synthetic RFC 2606/5737 test data.
* **Confluence / Pandoc Default:** Use `*` bullets exclusively (never `-`), insert a blank line after standalone bold labels (`**Request:**`, `**Note:**`), never wrap `http://` / `https://` URLs in inline backticks outside code blocks, and never put `[` or `]` inside Markdown table cells (document array item fields in dedicated sub-tables and bracketed regexes in fenced `text` blocks).

---

## Phase 4: Strict Static Validation Loop

**MAX_RETRIES = 3**

Run the bundled static validator via [scripts/validate-integration-doc.sh](scripts/validate-integration-doc.sh) (wrapping [scripts/validate-integration-doc.js](scripts/validate-integration-doc.js)):

```bash
bash skills/api-integration-doc-generator/scripts/validate-integration-doc.sh \
  <workspace_root>/ai/<ISSUE_KEY|local>/integration/
```

### Validator Gates (Every Violation Exits 1)

| Gate | Enforced Rules |
|------|----------------|
| `[SECTIONS]` | H1 title, `Version`/`Last Updated` metadata, and all 10 core H2 sections present |
| `[JSON]` | Every ```` ```json ```` block parses cleanly with `JSON.parse` (no `...`, comments, or trailing commas) |
| `[FENCE]` | Balanced code fences with no broken nested same-length backtick fences |
| `[CONFLUENCE]` | Only `*` unordered bullets (never `-`), blank line after standalone bold labels, no backticked `http(s)://` URLs, and no `[` / `]` inside Markdown table cells |
| `[SECURITY]` | No real 3-segment JWTs, private keys, AWS/GitHub/Slack/Stripe tokens, or hardcoded long Bearer tokens |
| `[HYGIENE]` | No unresolved `[VERIFY]`/`[DOĞRULANMALI]` markers and no `"..."`/whitespace-only JSON values |
| `[CURL]` | At least one `curl` command inside a shell block with placeholder/env-var tokens only |

Repeat fix -> re-validate until exit code is `0` (use `--allow-verify` only when delivering an intentionally flagged draft). Halt and report remaining failures if still failing after 3 retries.

---

## Phase 5: Delivery & Handoff

Present a concise summary containing:
1. Generated file path(s) (`<slug>-integration-guide_*.md`)
2. Contract verification summary (verified endpoints/fields + any remaining `[VERIFY]` items if explicitly retained)
3. `validate-integration-doc.sh` verification result (`0 issues`)

**Next Skill:**
* Use **postman-collection-generator** to generate executable Postman Collection v2.1 contract & E2E suites aligned with this guide.
* Use **eng-to-tr-translator** if a standalone English guide later needs localized Turkish text.
* Use **commit-message-generator** once documentation and related workspace changes are ready to commit.

---

## Supporting Files

* [references/CONTRACT_AND_DX_STANDARDS.md](references/CONTRACT_AND_DX_STANDARDS.md) — Code-first extraction matrix, consumer boundary rules, lean DX & OpenAPI alignment
* [references/RESILIENCE_AND_SECURITY.md](references/RESILIENCE_AND_SECURITY.md) — Auth lifecycle, idempotency, timeouts/retry/polling, rate/payload limits, RFC 9457 error catalog, versioning & PII hygiene
* [references/SHARED_TURKISH_TERMS.md](references/SHARED_TURKISH_TERMS.md) — Canonical protected Turkish technical terms and suffix harmony rules (synced from `shared/`)
* [references/TRANSLATION_AND_FORMATTING.md](references/TRANSLATION_AND_FORMATTING.md) — Turkish integration guide localization and default Confluence/Pandoc Markdown rules
* [assets/template-eng.md](assets/template-eng.md) — Open-source English integration guide template
* [assets/template-tr.md](assets/template-tr.md) — Open-source Turkish integration guide template
* [scripts/validate-integration-doc.sh](scripts/validate-integration-doc.sh) — Bash 3.2+ CLI wrapper for static integration guide validation
* [scripts/validate-integration-doc.js](scripts/validate-integration-doc.js) — Zero-dependency Node.js static validator
