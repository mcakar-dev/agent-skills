---
name: blog-post-reviewer
description: Reviews technical blog posts for OOP/SOLID violations, Clean Code, and technical accuracy. Use when the user requests article review, mentions blog post quality, draft auditing, or wants to validate code snippets in articles.
---

# Blog Post Review

## When to use this skill

Activate when the user wants to:
- Review a technical blog post or article draft
- Audit code snippets in articles for OOP/SOLID/Clean Code violations
- Verify technical accuracy of explanations
- Check text-to-code consistency (catch AI hallucinations)
- Validate framework-specific content for the article's target stack (Java/Spring Boot, React/TypeScript, Python, Cloud/SQL, etc.)

## Workflow

Copy this checklist and track progress:
```
Blog Post Review Progress:
- [ ] Phase 0: Check Input
- [ ] Phase 1: Scope Extraction
- [ ] Phase 2: Code Auditing
- [ ] Phase 3: Conceptual Review
- [ ] Phase 4: Tone & Clarity
- [ ] Phase 5: Reporting
- [ ] Phase 6: Action Triggers
```

---

## Phase 0: Check Input

1. Check if the user provided an article draft (pasted content or file/directory path).
2. **IF content or path provided:** Proceed to **Phase 1** to extract scope and review targets.
3. **IF no input:** Output: `"I am ready. Please paste the article draft or provide the file path for review."` and wait for input before Phase 1.

---

## Phase 1: Scope Extraction

### Detect input type

| Input Type | Action |
|------------|--------|
| File path (`.md`, `.mdx`, `.html`) | Read file content |
| Pasted markdown/text | Use directly |
| Directory path | Scan for blog post files |

### Identify review targets

Extract from the article:
1. **Primary stack & target versions** — Language(s), frameworks, libraries referenced
2. **All fenced code blocks** — Language, line count, content
3. **All technical claims** — Definitions, comparisons, architecture statements
4. **Framework references** — Version-specific APIs, annotations, configurations

---

## Phase 2: Code Auditing

Evaluate every code snippet against these criteria. See [references/CHECKLIST.md](references/CHECKLIST.md) for detailed rules.

### Priority order

| Priority | Category | Examples |
|----------|----------|----------|
| **P1** | Security | SQL injection, XSS, unvalidated input, hardcoded secrets |
| **P2** | OOP/SOLID | Anemic domain models, SRP violations, DIP violations, God classes |
| **P3** | Clean Code | Magic literals, long methods, poor naming, DRY violations |
| **P4** | Style & Conventions | Formatting, import style, language version compatibility |

### Code-specific checks

| Check | Question |
|-------|----------|
| **Compilability** | Does the code actually compile/run? |
| **Completeness** | Are imports, class declarations, and dependencies shown or noted? |
| **Bad vs Good** | If showing antipattern → solution flow, is the "good" code genuinely better? |
| **Modern APIs** | Does the code use current APIs for the article's stack (e.g., Java 17/21+, Spring Boot 3+, React 18/19, Python 3.12+)? |
| **Consistency** | Do all snippets use the same style, naming, and conventions? |

### Issue block format

```markdown
**Snippet:** `[Language — Context description]`

> **Code Under Review:**
> ```java
> // The specific lines that are problematic
> public void badMethod() { ... }
> ```

* **Severity:** `[CRITICAL / MAJOR / MINOR]`
* **Principle:** `[OOP / SOLID / CLEAN_CODE / SECURITY]`
* **The Issue:** [Explain strictly based on the violated principle. State the architectural implication.]
* **Refactored Solution:**
    ```java
    // The corrected version
    ```

---
```

### Severity definitions

| Severity | Criteria |
|----------|----------|
| **CRITICAL** | Security vulnerability, fundamentally wrong pattern taught to readers, broken code |
| **MAJOR** | SOLID/OOP violation, misleading best practice, significant Clean Code failure |
| **MINOR** | Naming issue, minor style inconsistency, missing optimization |

---

## Phase 3: Conceptual Review

Verify the article's textual content for accuracy.

### Accuracy checks

| Check | Detection |
|-------|-----------|
| **Text-Code Mismatch** | Text claims a feature/behavior the code does not demonstrate |
| **Hallucinated APIs** | Referenced methods, annotations, or classes that do not exist |
| **Wrong Definitions** | Incorrect definition of a pattern, principle, or concept |
| **Terminology Confusion** | Confusing related terms (e.g., Overloading vs Overriding, Composition vs Aggregation) |

### Output format

```markdown
**Accuracy Issue:** [Quote the specific claim]
* **Type:** `[TEXT_CODE_MISMATCH / HALLUCINATED_API / WRONG_DEFINITION / TERMINOLOGY_CONFUSION]`
* **The Issue:** [Explain what is wrong and what is correct]
* **Correction:** [Provide the accurate statement]
```

---

## Phase 4: Tone & Clarity

### Readability checks

| Check | Question |
|-------|----------|
| **Logical Flow** | Do sections follow a coherent progression? |
| **Jargon Level** | Is technical jargon explained on first use? |
| **Redundancy** | Are there duplicate explanations or repeated information? |
| **Audience Match** | Is the complexity appropriate for the target audience? |

### Stack & framework version checks (apply to the article's target stack)

| Stack | Minimum Target | Common Violations |
|-------|----------------|-------------------|
| Spring Boot | 3.x | Using `javax.*` instead of `jakarta.*`, deprecated `WebSecurityConfigurerAdapter` |
| Java | 17+ / 21+ | Pre-Java 17 boilerplate where `record`, switch expressions, or `.toList()` fit |
| React / TypeScript | React 18+ / TS 5+ | `any` types, direct state mutation, missing `useEffect` cleanup/deps |
| Python | 3.12+ | Legacy string formatting, mutable default arguments, bare `except:` |

### Output format

```markdown
**Clarity Issue:** [Quote or reference the section]
* **Type:** `[FLOW / JARGON / REDUNDANCY / AUDIENCE / FRAMEWORK_VERSION]`
* **The Issue:** [Explain what is wrong]
* **Suggestion:** [Provide the improvement]
```

---

## Phase 5: Reporting

**Do not summarize. Do not praise.** Output strictly using the template.

Use template: [assets/review-template.md](assets/review-template.md)

### Report sections

1. **Code Audit** — All code issues with severity, principle, and refactored solutions
2. **Conceptual Review** — All accuracy and terminology issues
3. **Tone & Clarity** — All readability and framework version issues
4. **Final Verdict** — APPROVED or NEEDS REVISION with action summary

Output the report in chat by default; if the user requests saving to disk, write to `<workspace_root>/ai/blog-reviews/review-<slug>-<YYYY-MM-DD>.md`.

---

## Phase 6: Action Triggers

After the full review, end with:

```
I have identified [X] code issues ([Y] CRITICAL, [Z] MAJOR, [W] MINOR) and [N] conceptual issues.

Would you like me to:
1. Generate a corrected version of all code snippets?
2. Rewrite problematic sections with accurate explanations?
3. Show detailed architectural implications for CRITICAL issues?
```

---

## Quick reference

### Severity quick guide

| Find | Severity | Category |
|------|----------|----------|
| SQL injection in snippet | CRITICAL | SECURITY |
| `@Autowired` on field | CRITICAL | SOLID |
| Anemic domain model | MAJOR | OOP |
| SRP violation | MAJOR | SOLID |
| Text says X, code does Y | MAJOR | ACCURACY |
| Non-existent API referenced | MAJOR | ACCURACY |
| Magic number in snippet | MINOR | CLEAN_CODE |
| Overloading/Overriding confused | MINOR | TERMINOLOGY |
| `javax.*` in Spring Boot 3 | MAJOR | FRAMEWORK |

---

## Tone & Style

- **Radical Candor.** No fluff. No pleasantries. Go straight to flaws.
- **Strict Technical Lead.** Do not use "Great job" or "Nice article."
- **Teach on CRITICAL.** Explain why the issue misleads readers and the architectural impact.
- **Verify everything.** Treat every claim as suspect until code proves it.
- **Strict Architect Persona.** Prioritize technical accuracy, security, and Clean Code / SOLID discipline.
