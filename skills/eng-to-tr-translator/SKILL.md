---
name: eng-to-tr-translator
description: Translates English text to Turkish while preserving technical terms in English. Use when the user wants to translate documentation, messages, user stories, or any text from English to Turkish.
---

# English to Turkish Translator

## When to use this skill

Activate when the user wants to:
- Translate English text (documentation, messages, comments, user stories) to Turkish
- Convert English technical documents to Turkish while keeping technical vocabulary intact
- Review or improve existing English-to-Turkish translations
- Verify that technical terms were not incorrectly translated

## Core Rule

**Keep globally recognized technical terms in English.** Translate headers and body text to Turkish, while preserving technical vocabulary defined in [references/SHARED_TURKISH_TERMS.md](references/SHARED_TURKISH_TERMS.md) and [references/TECHNICAL_TERMS.md](references/TECHNICAL_TERMS.md).

---

## Workflow

Copy this checklist and track progress:
```
Translation Progress:
- [ ] Phase 1: Input Validation
- [ ] Phase 2: Technical Term Scan
- [ ] Phase 3: Translation
- [ ] Phase 4: Post-Translation Validation
- [ ] Phase 5: Output
```

---

## Phase 1: Input Validation

1. Accept input as:
   - Raw English text (pasted or typed in the prompt)
   - File path to an English `.md`, `.txt`, or other text file

2. Validate the input is in English. If mixed or unclear, ask: **"Is this text fully in English?"**

3. If an output file path is specified, confirm the path before writing.

---

## Phase 2: Technical Term Scan

1. Load the protected terms dictionary from [references/SHARED_TURKISH_TERMS.md](references/SHARED_TURKISH_TERMS.md) and [references/TECHNICAL_TERMS.md](references/TECHNICAL_TERMS.md).

2. Scan the input text and **tag every occurrence** of a protected technical term so it stays in English in Phase 3.

3. **Unrecognized technical terms:**
   - If a term is a globally recognized software engineering term, acronym, or product/protocol name (e.g., `Kafka`, `Redis`, `Idempotency`, `OpenAPI`), **preserve it in English by default** without interrupting the user.
   - Ask the user **only** if a term is genuinely ambiguous between domain business prose and technical terminology:
     ```
     Ambiguous term: "<term>". Keep in English or translate?
     ```

4. **Count tagged terms.** Maintain a total of preserved term occurrences for the Phase 5 summary.

---

## Phase 3: Translation

Apply these rules strictly (see [references/EXAMPLES.md](references/EXAMPLES.md) for a full documentation example):

### What to translate
- Headers and section titles
- Body text, descriptions, and explanations
- Bullet point and table cell prose (non-technical parts)

### What NOT to translate
- Terms in [references/SHARED_TURKISH_TERMS.md](references/SHARED_TURKISH_TERMS.md) / [references/TECHNICAL_TERMS.md](references/TECHNICAL_TERMS.md)
- Code blocks, inline code identifiers, variable names, file paths
- Proper nouns (product names, company names) and acronyms (`JWT`, `SSL`, `API`, `REST`, `SOAP`)

### Grammar and style rules

Follow [references/GRAMMAR_RULES.md](references/GRAMMAR_RULES.md) for:
- Turkish apostrophe usage and vowel/consonant harmony on English terms
- SOV sentence structure
- Formal register (`siz` form)
- Natural mid-sentence casing (acronyms and named patterns keep standard caps; standalone loanwords remain consistent within the document)

---

## Phase 4: Post-Translation Validation

Run these checks on the translated output:

| Check | Action if Failed |
|-------|-----------------|
| Any protected term translated? | Revert to English form |
| Turkish suffix harmony correct? | Fix vowel/consonant harmony |
| Sentence structure natural? | Restructure to SOV if needed |
| Code blocks untouched? | Restore original code blocks |
| Consistent terminology? | Align all occurrences |

---

## Phase 5: Output

1. Present the translated text to the user.

2. If an output file path was specified, write the result to file.

3. Summary:
   ```
   Translation complete.
   - Input: [source description]
   - Output: [target description]
   - Protected terms preserved: [count]
   - Ambiguous terms clarified: [count, if any]
   ```

---

## Examples

### Input (English)
```
The deploy pipeline failed. Create a merge request with the bugfix 
and push it to the feature branch. Set the timeout to 5000ms and 
add a retry mechanism for the endpoint.
```

### Output (Turkish)
```
Deploy pipeline başarısız oldu. Bugfix ile bir Merge Request oluşturun
ve feature branch'e push edin. Endpoint için timeout'u 5000ms olarak
ayarlayın ve bir retry mekanizması ekleyin.
```

### Bad Translation (What to avoid)
```
Dağıtım boru hattı başarısız oldu. Hata düzeltme ile bir birleştirme
isteği oluşturun ve özellik dalına itin.
```

---

## Tone & Style

- Formal register. Use `siz` form for professional documentation.
- Radical Candor. No fluff.
- When in doubt about a technical term, keep it in English.
