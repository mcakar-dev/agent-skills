# Skill Examples

Reference examples for creating different types of Agent Skills using valid nested Markdown fences.

---

## Example 1: Code Review Skill

````markdown
---
name: reviewing-code
description: Performs automated code review for security, performance, and maintainability. Use when the user asks for code review, wants to review staged changes, or needs feedback on code quality.
compatibility: Requires git
---

# Code Review

## Workflow

```
Review Progress:
- [ ] Step 1: Get changes (git diff --staged)
- [ ] Step 2: Analyze structure
- [ ] Step 3: Check for bugs
- [ ] Step 4: Review security
- [ ] Step 5: Generate report
```

## Issue categories

- `[CRITICAL]` — Must fix before merge
- `[MAJOR]` — Should fix
- `[MINOR]` — Nice to have
````

---

## Example 2: Skill with Scripts

**Directory structure:**
```text
pdf-processing/
├── SKILL.md
├── scripts/
│   ├── extract_text.py
│   ├── fill_form.py
│   └── validate.py
└── references/
    └── FORMS.md
```

**`SKILL.md`:**
````markdown
---
name: processing-pdfs
description: Extracts text and tables from PDFs, fills forms, and merges documents. Use when working with PDF files or when the user mentions PDFs.
compatibility: Requires Python 3.9+
---

# PDF Processing

## Quick start

```bash
python scripts/extract_text.py input.pdf output.txt
```

## Form filling workflow

```
- [ ] Step 1: Analyze form (scripts/extract_text.py)
- [ ] Step 2: Create field mapping
- [ ] Step 3: Fill form (scripts/fill_form.py)
- [ ] Step 4: Validate (scripts/validate.py)
```

For form details, see `[references/FORMS.md](references/FORMS.md)`.
````

---

## Example 3: Domain-Specific Skill

**Directory structure:**
```text
analyzing-data/
├── SKILL.md
└── references/
    ├── finance.md
    ├── sales.md
    └── marketing.md
```

**`SKILL.md`:**
````markdown
---
name: analyzing-data
description: Analyzes business data across finance, sales, and marketing domains. Use when the user asks about metrics, reports, or data analysis.
---

# Data Analysis

## Available domains

| Domain | Reference |
|--------|-----------|
| Finance | `[references/finance.md](references/finance.md)` |
| Sales | `[references/sales.md](references/sales.md)` |
| Marketing | `[references/marketing.md](references/marketing.md)` |
````

---

## Example 4: Template-Based Skill

````markdown
---
name: generating-reports
description: Generates structured reports in Markdown format. Use when the user needs a report, summary, or structured documentation.
---

# Report Generation

## Report template

```markdown
# [Report Title]

## Executive Summary
[One paragraph overview]

## Key Findings
- Finding 1
- Finding 2

## Recommendations
1. Action item 1
```
````

---

## Example 5: Skill with Verification Loop

````markdown
---
name: writing-tests
description: Generates unit tests with coverage verification. Use when the user asks for tests, mentions TDD, or wants to improve test coverage.
compatibility: Requires Gradle and JaCoCo
---

# Test Generation

## Workflow with verification

```
- [ ] Step 1: Analyze source code
- [ ] Step 2: Generate test cases
- [ ] Step 3: Run tests
- [ ] Step 4: Check coverage
- [ ] Step 5: Iterate if coverage < target
```

## Step 4: Check coverage

```bash
./gradlew test jacocoTestReport
```

If coverage < target, return to Step 2 and add tests for uncovered lines.
````
