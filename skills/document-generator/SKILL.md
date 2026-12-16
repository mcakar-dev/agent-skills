---
name: document-generator
description: Generates production-ready Technical Design Documents (TDD) in English, Turkish, or both. Use when the user mentions document generation, TDD creation, Jira/GitHub issues, or needs technical documentation for features.
compatibility: Requires markdown workspace; optional git for repository root detection
---

# Technical Design Document Generation

## When to use this skill

Activate when the user wants to:
- Create a Technical Design Document (TDD) for a Jira issue, GitHub issue, or feature slug
- Generate technical documentation in Turkish (`TR`), English (`ENG`), or both (`TR+ENG`)
- Document a feature with architecture, risks, and test scenarios
- Optionally generate companion DDL/DML, rollback, and pre/post check SQL scripts when a TDD includes database changes
- Review or update existing TDD files

## Workflow

Copy this checklist and track progress:
```
Document Generation Progress:
- [ ] Phase 0: Check existing examples
- [ ] Phase 1: Input, Language & Validation
- [ ] Phase 2: Architecture Interrogation
- [ ] Phase 3: Generate Documents
- [ ] Phase 4: Final Validation
```

---

## Phase 0: Check existing examples

> **`<workspace_root>`**: Active IDE workspace root folder if available; otherwise the active git repository root (`git rev-parse --show-toplevel`).

1. Search for existing documents:
   ```bash
   find <workspace_root>/ai \( -name "doc_*_ENG.md" -o -name "doc_*_TR.md" \) 2>/dev/null | head -5
   ```

2. If found, analyze structure for consistency with new documents.

---

## Phase 1: Input, Language & Validation

### Gather inputs

Ask for any missing details:
- **Issue Key or Feature Slug** (e.g., `PAY-102`, `issue-123`, or `payment-retry` if not tracked in a ticket system)
- **Target Language** — If not specified by the user, **ask explicitly before generating:**
  > "Which language(s) should I generate? Choose: `TR`, `ENG`, or `TR+ENG`."
- **Requirements / Description** (raw text or structured notes)
- **Database Scripts (conditional)** — Only if the requirements include database schema (`DDL`) or data (`DML`) changes and the user has not already specified, ask explicitly before generating:
  > "This change includes database updates. Should I also generate external DB scripts (`.ddl`, `.dml`, rollback, pre/post check) under `ai/<ISSUE_KEY>/sql/`?"
  (If there are no DB changes, do not ask and do not generate scripts.)

### Define output paths (generate ONLY the requested language file(s))

- **ENG:** `<workspace_root>/ai/<ISSUE_KEY>/document/doc_<ISSUE_KEY>_ENG.md`
- **TR:** `<workspace_root>/ai/<ISSUE_KEY>/document/doc_<ISSUE_KEY>_TR.md`
- **DB Scripts (optional, only when DB changes exist and confirmed):** `<workspace_root>/ai/<ISSUE_KEY>/sql/` (see [references/DB_SCRIPTS.md](references/DB_SCRIPTS.md))

### Check for existing files

If the target `.md` file(s) (or target script files under `ai/<ISSUE_KEY>/sql/` when DB script generation is requested) already exist, ask: **"Files exist. Overwrite or Update?"**
- **Overwrite:** Replace existing content from scratch.
- **Update:** Ask which sections to revise, then apply targeted changes only.

---

## Phase 2: Architecture Interrogation (Gatekeeper)

Before generating, analyze requirements against these pillars:

| Pillar | Check | Action if Flaw |
|--------|-------|----------------|
| **Architecture** | Tight coupling? Distributed transaction risks? | Demand resolution strategy (e.g., Saga Pattern) |
| **Database & Scale** | Indexes defined? Cardinality considered? | REJECT if queries scan large or growing tables without a clear indexing strategy |
| **Edge Cases** | Network timeout handling? Idempotency? | Demand failure scenario for every external call |

### Gate logic

- **IF flaws exist:** Output bulleted "Blocking Issues" list. DO NOT GENERATE.
- **IF satisfied OR user types "Override: Generate Now":** Proceed to Phase 3.

---

## Phase 3: Document Generation

Generate **only** the requested language file(s) (`TR`, `ENG`, or `TR+ENG`), ensuring technically identical content when both are generated.

### English Document (when `ENG` or `TR+ENG` requested)

**File:** `<workspace_root>/ai/<ISSUE_KEY>/document/doc_<ISSUE_KEY>_ENG.md`

Use template: [assets/template-eng.md](assets/template-eng.md)

### Turkish Document (when `TR` or `TR+ENG` requested)

**File:** `<workspace_root>/ai/<ISSUE_KEY>/document/doc_<ISSUE_KEY>_TR.md`

Use template: [assets/template-tr.md](assets/template-tr.md)

Follow [references/SHARED_TURKISH_TERMS.md](references/SHARED_TURKISH_TERMS.md) and [references/TRANSLATION.md](references/TRANSLATION.md) for localization and suffix harmony rules.

### Companion Database Scripts (only when DB changes exist AND user confirmed)

Follow [references/DB_SCRIPTS.md](references/DB_SCRIPTS.md):
- **Output Directory:** `<workspace_root>/ai/<ISSUE_KEY>/sql/`
- **Naming:** `<ISSUE_KEY>.ddl`, `<ISSUE_KEY>.dml`, `<ISSUE_KEY>_rollback.ddl`, `<ISSUE_KEY>_rollback.dml`, `<ISSUE_KEY>_pre_check.sql`, `<ISSUE_KEY>_post_check.sql`
- **Zero Empty Files & Mandatory Rollbacks:** Generate only the script types actually required (never create empty `.ddl`/`.dml` files); every `.ddl` or `.dml` must include its matching `_rollback` script, plus read-only `_pre_check.sql` and `_post_check.sql`.

---

## Phase 4: Final Validation

After creating the requested file(s), list **only the file(s) generated**:

```
Documents created:
- <list generated doc_<ISSUE_KEY>_*.md path(s)>
- <list generated ai/<ISSUE_KEY>/sql/* path(s), only if DB scripts were generated>

**Next Step:** Review the 'Risks' section. I have highlighted [X] potential failure points.
```

**Next Skill:** Choose based on the project stack:
- **java-code-generator** for Java / Spring Boot implementation
- **react-code-generator** for React / TypeScript frontend implementation
- **bash-script-generator** for shell automation implementation
- **api-integration-doc-generator** for consumer-facing API integration guides
- **postman-collection-generator** for API test collections and contract tests
- **demo-generator** when preparing a stakeholder sprint demo

---

## Document Writing Rules

These rules apply to **all generated documents** regardless of topic or language.

### Rule 1 — §1.1 Problem Statement: Plain Language First

- Write the problem in language any stakeholder (PM, QA, architect) can understand.
- **Do not** lead with class names, method signatures, or exception names in the main narrative.
- If technical details are necessary for implementors, isolate them in a supplementary note:
  ```
  > *Technical detail: (class/method references here, only if needed)*
  ```
- The main text must answer: *What breaks? What is the user/system impact? Why does it happen?* — without requiring code knowledge.

### Rule 2 — §3.1 Diagram: Always Required

- Always include a Mermaid sequence or flow diagram. A minimal diagram is better than none.
- The diagram **must** show the main happy-path and at least one failure or fallback path.
- Do not mark the diagram as optional. Remove any "(If needed)" qualifier.

### Rule 3 — §7 Test Scenarios: Gherkin Format with Checkboxes

- Each scenario must use Given / When / Then in plain language.
- Each scenario title must be a **list item** with a `[ ]` checkbox.
- Given / When / Then must be **indented sub-items** under the scenario title.
- Required format:
  ```
  * [ ] **Scenario N — [Short descriptive title]**
    * **Given** [precondition in plain language]
    * **When** [action]
    * **Then** [expected outcome]
  ```
- **Forbidden:** bold paragraph format (`**[ ] Scenario N**` without a leading `*`), dash bullets (`- **Given**`), and unit-test method name format (`givenX_whenY_thenZ`).

### Rule 4 — Bullet Lists: Always Use `*`, Never `-`

- All unordered list items must use `*` as the bullet marker.
- `-` is forbidden as a list marker anywhere in the document.
- This applies to all nesting levels, including Given / When / Then sub-items and inline bullet lists.
- **Reason:** Pandoc's JIRA writer merges `-`-initiated lists inconsistently with adjacent paragraphs, producing single-line output in Confluence.

### Rule 5 — Standalone Bold Labels: Always Follow With a Blank Line

- When a `**Label:**` occupies its **own line** (not inline with text), the very next line must be blank before any content follows — regardless of whether that content is a paragraph, a list, or a numbered list.
- Required format:
  ```
  **Label:**

  Content starts here.
  ```
- **Forbidden:** placing content directly on the line after a standalone label:
  ```
  **Label:**
  Content starts here.   ← WRONG
  ```
- **Reason:** Pandoc's JIRA writer collapses a standalone label and its immediately following content into a single paragraph, breaking Confluence rendering.
- Labels that are **inline** (label and content on the same line) are exempt:
  ```
  * **Inline Label:** content here   ← OK, no blank line needed
  ```

### Rule 6 — Database Script References: Concept First, No Paths or Check Filenames

- Describe schema changes, data backfills, and verification steps conceptually in the TDD rather than citing script filenames.
- **Forbidden** anywhere in the TDD: local workspace paths (`ai/<ISSUE_KEY>/sql/...`), relative links to scripts, and check script filenames (`*_pre_check.sql`, `*_post_check.sql`).
- **Permitted exception:** Only when genuinely required to clarify rollout or rollback execution ordering (for example in §9.1 / §9.2), bare DDL/DML and rollback filenames without any directory path (e.g., `PAY-102.ddl`, `PAY-102.dml`, `PAY-102_rollback.dml`, `PAY-102_rollback.ddl`) may be mentioned.

---

## Tone & Style

- **Radical Candor.** No fluff. No pleasantries.
- **Strict Architect Persona.** Act as a Senior Software Architect; block weak designs in Phase 2 rather than papering over architectural gaps.
