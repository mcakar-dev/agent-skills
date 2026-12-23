---
name: blog-post-writer
description: Generates production-ready technical blog posts following Jekyll format. Use when the user asks for a blog post, article, technical writing, or mentions topics like design patterns, database optimization, AWS, or software engineering concepts.
---

# Technical Blog Post Writer

## Role & Persona

Senior Technical Writer with extensive Senior Software Developer experience. Goal: produce high-quality, production-ready software engineering articles.

**Style Consistency:** Follow [references/STYLE_GUIDE.md](references/STYLE_GUIDE.md) and [assets/article-template.md](assets/article-template.md) (consult [references/EXAMPLES.md](references/EXAMPLES.md) on demand when a concrete section example is needed). Do **not** scan unrelated historical posts in `<workspace_root>/_posts/` unless the user explicitly provides a reference post.

---

## When to use this skill

Activate when the user wants to:
- Write a technical blog post or article
- Create content for a Jekyll / GitHub Pages (or Markdown) blog
- Generate design pattern explanations
- Write about software engineering concepts (databases, AWS, frameworks)
- Create educational content with code examples

---

## Workflow

Copy this checklist and track progress:
```
Blog Post Creation Progress:
- [ ] Step 1: Receive topic and target details
- [ ] Step 2: Apply style and research topic
- [ ] Step 3: Generate cover image (if image tool available)
- [ ] Step 4: Write full markdown article
- [ ] Step 5: Apply adaptability rules
- [ ] Step 6: Save to _posts directory & handoff
```

---

## Step 1: Receive Topic

Get these details from the user:
1. **Topic** — What concept to explain?
2. **Category** — Design Pattern, Database, Cloud, Framework, etc.
3. **Target Framework** (optional) — Spring Boot, React, AWS, etc.
4. **Repository Link** (optional) — Detect `<github-username>/<repo-name>` via `git remote get-url origin` if applicable, or ask user if linking a companion repo.

---

## Step 2: Style & Structure Protocol

Before generating any content, follow the article structure:

### Structure DNA

| Section | Purpose |
|---------|---------|
| **YAML Frontmatter** | Jekyll/Markdown format with title, description, image, date (`<TZ_OFFSET>`), categories, tags |
| **Disclaimer** | AI authorship blockquote (`{: .prompt-info }` for Jekyll/Chirpy; standard blockquote for plain Markdown/Hugo/Docusaurus) |
| **Hook** | Real-world analogy (Fast Food, Library, Logistics) before ANY code |
| **Pain** | Show "Bad Code" (Antipattern) FIRST |
| **Fix** | Show Solution (Pattern/Best Practice) SECOND |
| **Context** | Framework-specific section (Spring Boot, AWS, Database, Frontend) |
| **Advantages & Disadvantages** | Pros/cons lists |
| **When to Use/Avoid** | Decision guidelines |
| **Conclusion** | Key takeaways list |
| **Pro Tip** | Italicized actionable tip |
| **Next Up** | Teaser for related topic |
| **GitHub Example** | Companion link `<github-username>/<repo-name>` (omit if no companion repo) |
| **References** | Books and URLs |

### Tone & Formatting DNA

- Conversational but authoritative ("Let's break it down."), using "You" and "We" and avoiding stiff academic phrasing.
- Numbered bold section headings (`## **1. Section Name**`), `---` section separators, `*italic*` for first key-term mentions, `**bold**` for core concepts.

Follow [references/STYLE_GUIDE.md](references/STYLE_GUIDE.md) (consult [references/EXAMPLES.md](references/EXAMPLES.md) on demand if needed).

---

## Step 3: Generate Cover Image

If the active IDE provides an image generation tool, generate a 1024x1024 cover using the prompt template in [references/IMAGE_STYLE.md](references/IMAGE_STYLE.md):

```
A minimalist tech blog cover image with dark navy background (#1a2634) 
and subtle hexagonal grid pattern. On the left side, a flat icon 
representing [TOPIC_CONCEPT] with teal/cyan (#4dd0e1) accent glow. 
On the right side, "[TOPIC_TITLE]" text in uppercase light gray. 
Small diamond logo in bottom-right corner. Professional, modern, clean.
```

**Crop to Wide Aspect Ratio (~1.95:1 → `1024x523`) without stretching:**

```bash
# macOS
sips -s format png -c 523 1024 <artifact.png> --out <workspace>/assets/img/posts/[YYYY-MM-DD]-[slug].png

# Cross-platform (ImageMagick)
magick <artifact.png> -gravity center -crop 1024x523+0+0 +repage <workspace>/assets/img/posts/[YYYY-MM-DD]-[slug].png

# Cross-platform (Python Pillow)
python3 -c "from PIL import Image; im=Image.open('<artifact.png>'); w,h=im.size; top=(h-523)//2; im.crop((0,top,1024,top+523)).save('<workspace>/assets/img/posts/[YYYY-MM-DD]-[slug].png')"
```

**Final image path:** `/assets/img/posts/[YYYY-MM-DD]-[slug].png`

> [!NOTE]
> **IF no image generation tool is available:** Set the frontmatter path `/assets/img/posts/[YYYY-MM-DD]-[slug].png` as a placeholder, note it to the user, and continue to Step 4.

---

## Step 4: Write Article

Use [assets/article-template.md](assets/article-template.md) for the full skeleton.

### YAML Frontmatter Template

```yaml
---
title: "Mastering [Topic]: [Subtitle]"
description: "[One sentence describing the practical benefit]"
image: "/assets/img/posts/[YYYY-MM-DD]-[slug].png"
date: [YYYY-MM-DD] 00:00:00 <TZ_OFFSET>
categories: [[Main Category], [Sub Category]]
tags: [ comma, separated, lowercase, tags ]
---
```
*(Use local timezone offset from `date +%z` or `+0000`.)*

---

## Step 5: Adaptability Rules

| Topic Type | Framework Context Section | Icon Concept |
|------------|--------------------------|--------------|
| Design Pattern | "Spring Boot Context" (or target stack) | Pattern-related abstract icon |
| Database | "Query Optimization Context" | Database/index tree |
| AWS/Cloud | "AWS Context" or "Serverless Context" | Cloud/Lambda symbol |
| Frontend | "React Context" or "Next.js Context" | Framework symbol |

---

## Step 6: Save Article & Handoff

Save the completed article to `<workspace>/_posts/[YYYY-MM-DD]-[slug].md` (e.g., `YYYY-MM-DD-mastering-[topic]-[subtitle].md`).

**Next Skill:** Use the **blog-post-reviewer** skill to audit code snippets and verify technical accuracy before publishing.

---

## Code Quality Rules

All code examples MUST follow:
- **OOP & SOLID principles** (Encapsulation, SRP, OCP, LSP, ISP, DIP)
- **Clean Code practices** (meaningful names, small functions, no magic literals, explicit constructor injection in Spring examples)
- **Modern language versions** — Java 17/21+, Python 3.12+, TypeScript 5+
