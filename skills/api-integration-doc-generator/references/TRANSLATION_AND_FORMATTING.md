# Turkish Localization & Confluence-Safe Formatting

Localization rules and Pandoc/Confluence-compatible Markdown formatting standards for API integration guides.

Canonical protected technical terms, suffix harmony, and Turkish grammar rules live in [SHARED_TURKISH_TERMS.md](SHARED_TURKISH_TERMS.md).

---

## 1. Turkish Localization Rules

* **Formal Register & Order:** Use formal `siz` register and natural Turkish SOV sentence order across all prose, headings, and table descriptions.
* **Protected Technical Terms:** Keep globally recognized terms from [SHARED_TURKISH_TERMS.md](SHARED_TURKISH_TERMS.md) in English and separate Turkish suffixes with an apostrophe matching the English pronunciation of the final syllable (e.g., `Endpoint'e`, `Payload'da`, `Token'ın`, `Header'lar`, `Sandbox'ta`).
* **Terminology Consistency Within a Document:** Pick one consistent form per document and never mix alternatives:
  * Use `Response` consistently (do not alternate between `Response Yapısı` and `Yanıt Yapısı`).
  * Use `Request` consistently (do not alternate between `Request Gövdesi` and `İstek Gövdesi`).
  * Standardize Turkish domain terms (e.g., pick `provizyon` or `provision`, `İYS` or `IYS`, and apply uniformly).
* **Code Tokens:** Always wrap JSON field names, enum values, HTTP methods, paths, and status codes in backticks (e.g., `` `POST` ``, `` `202 Accepted` ``, `` `traceId` ``).

### Bad vs Good Localization

````markdown
<!-- Bad: Over-translated technical terms and missing apostrophe harmony -->
Uç noktaya başlıkta belirteç gönderin. Yanıt yükü içindeki kimliği günlüğe yazın.

<!-- Good: Natural Turkish with protected technical terms and proper suffix harmony -->
Endpoint'e `Authorization` Header'ı ile Bearer Token gönderin. Response Payload'daki `traceId` değerini loglayın.
````

---

## 2. Confluence / Pandoc JIRA-Writer Safe Markdown (Always Applied)

These rules apply by default to **both English and Turkish** integration guides so generated Markdown renders cleanly in IDEs, GitHub, and Pandoc JIRA exports (`pandoc <file>.md -f markdown-task_lists -t jira -o <file>_confluence.txt`) without conversion failures:

1. **Bullet Lists — Always `*`, Never `-`:**
   * All unordered list items at every nesting level must use `*` as the list marker.
   * `-` is forbidden as an unordered list marker outside fenced code blocks.
   * Reason: Pandoc's JIRA writer merges `-`-initiated lists inconsistently with adjacent paragraphs, collapsing items into single lines.
2. **Standalone Bold Labels — Always Follow With a Blank Line:**
   * When a bold label (`**Note:**`, `**Request:**`, `**Önemli:**`) occupies its own line before a paragraph, list, table, or code block, leave an empty line immediately after it.
   * Inline bold labels (`* **Version:** 1.0.0`) stay on one line and do not need an extra blank line.
3. **Blank Lines Around Blocks:**
   * Always leave a blank line before and after headings (`#`, `##`, `###`), fenced code blocks, and Markdown tables.
4. **Strict JSON & Code Fences:**
   * Every ```` ```json ```` block must contain complete, valid JSON that passes `JSON.parse` (no `...` ellipsis, no comments, no trailing commas).
   * Balance all code fences; when nesting Markdown or code inside a Markdown example, use a longer outer fence (4 backticks ```` ````markdown ````).
5. **No Orphan Headings or Empty Sections:**
   * Every numbered step list or subsection must have its explicit Markdown heading (never drop a section header before a numbered list).
6. **No Manual Markdown TOCs or Diagrams:**
   * Manual Markdown table-of-contents anchors break on Turkish characters during Pandoc/Confluence conversion; use the Section 1 Endpoint Summary table instead, and avoid embedded diagram blocks so Confluence renders reliably without extra plugins.
7. **No Inline Backticks Around Full URLs (`http://` / `https://`):**
   * Outside fenced code blocks (especially in Environment tables and metadata), write full URLs as plain text (`https://api-sandbox.example.com/orders`) or Markdown links (`[label](https://api-sandbox.example.com/orders)`), never wrapped in backticks.
   * Reason: Pandoc `-t jira` emits `{{https://...}}`; Confluence's auto-linker converts the URL into a link widget inside `{{...}}`, splitting literal `{{` and `}}` onto separate lines.
8. **No Square Brackets (`[` / `]`) Inside Markdown Table Cells:**
   * Never place array notation (`parameters[].key`, `exception.messages[].code`, `fileList[n].fileName`) or bracketed regexes (`^[A-Za-z0-9_-]+$`, `^\+[1-9]\d{7,14}$`) inside Markdown table cells (valid Markdown links `[label](https://...)` are the only permitted bracket syntax).
   * Document array item fields in dedicated sub-tables (e.g., `#### parameters Item Fields` / `#### parameters Öğesi Alanları`) and place complex regexes in fenced ```` ```text ```` blocks below the table.
   * Reason: Pandoc `-t jira` escapes `[` / `]` and backslashes (`\[...\]`, `&bsol;`) inside table rows, which causes Confluence's Wiki Markup importer to emit broken `<ac:structured-macro ac:name="unmigrated-wiki-markup">` CDATA cells.
