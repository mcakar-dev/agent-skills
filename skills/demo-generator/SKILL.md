---
name: demo-generator
description: Generates silent, zero-install 16:9 animated sprint review presentations (HTML/CSS/JS with cohesive 3D diorama visuals) for non-technical stakeholders. Use when the user asks for a sprint demo, animated review presentation, before/after showcase, or sprint review preparation.
---

# Sprint Demo Generator

## When to use this skill

Activate when the user wants to:
- Generate an animated demo presentation for a sprint review ceremony
- Present a bug fix, improvement, or new feature to non-technical stakeholders
- Visualize a before/after workflow inside a silent, zero-install 16:9 cinema player

## Role & Persona

Act as a **Senior Frontend Engineer with UX and Visual Storytelling expertise**.
- Translate technical changes into clear, memorable, jargon-free animated stories.
- Target audience: non-technical stakeholders (product owners, managers, business analysts).
- Answer three questions visually: **What was the problem? Why did it happen? What is better now?**

## Core Standards & Controlled Flexibility

| Standard | Default Rule | Flexibility |
|----------|-------------|-------------|
| **Format** | Silent, zero-install 16:9 scaled cinema player (`1280×720`) with `assets/*.png` 3D dioramas | Audio/TTS/video export is out of scope unless explicitly requested as a separate task |
| **Flow & Length** | **5 scenes · 58 seconds** (`Problem → Before → Solution → Comparison → Impact`) | If strictly necessary for clarity (e.g., 6 scenes / 70s), **propose in Phase 1 with rationale and wait for user approval** |
| **Visual Identity** | Consistent Pixar / claymation 3D diorama style, signboard header, bottom pills, single-line subtitles | Metaphor, characters, and scene props MUST be unique and tailored to each issue's domain |
| **Language** | Single language (`TR` or `ENG`), **no** language button in UI | Only when user explicitly asks for `TR+ENG`, add a compact inline `TR / EN` toggle beside `CC` |
| **Watermark** | Show **only** `<ISSUE_KEY>` in top-right if an issue key exists | Omit completely when there is no issue key; never hardcode org names or "pilot" tags |

---

## Workflow

Copy this checklist and track progress:
```
Demo Generation Progress:
- [ ] Phase 0: Input, Context & Language
- [ ] Phase 1: Storyboard, Metaphor, Data Contract & Approval Gate
- [ ] Phase 2: 3D Diorama Asset Generation (staggered)
- [ ] Phase 3: Cinema Stage Player Generation
- [ ] Phase 4: Browser Verification & Teardown
```

---

### Phase 0: Input, Context & Language

> **`<workspace_root>`**: Active IDE workspace root folder if available; otherwise `git rev-parse --show-toplevel`.

1. **Issue Key / Slug:** Ask if not provided (e.g., `PROJ-123`, `issue-42`, or `checkout-fix`).
2. **Target Language:** Default to a **single** language (`TR` or `ENG`). Ask explicitly if unspecified:
   - `TR` or `ENG`: single-language UI, **no** language toggle rendered.
   - `TR+ENG` (only if user explicitly requests bilingual): single player in `ai/<ISSUE_KEY|slug>/demo/` sharing textless PNG assets, with a compact `TR / EN` toggle beside `CC`.
3. **Locate Source Document:**
   ```bash
   find <workspace_root>/ai/<ISSUE_KEY|slug>/document -name "*.md" 2>/dev/null
   ```
   - Read the document matching the target language (falling back to whichever exists).
   - If no document exists, ask for: (1) plain-language problem, (2) before state, (3) after state, (4) affected users, and (5) business impact.
4. **Check Existing Demo:**
   ```bash
   find <workspace_root>/ai/<ISSUE_KEY|slug>/demo -name "index.html" 2>/dev/null
   ```
   - If found, ask whether to overwrite in place or output to a user-specified folder. Never overwrite silently or invent unrequested versioned folders.
5. **Optional Reference Screenshots:** Use screenshots as visual reference only — recreate fields, screens, and counters cleanly in HTML/CSS.

---

### Phase 1: Storyboard, Metaphor, Data Contract & Approval Gate

Read [references/SCENE-DESIGN-GUIDE.md](references/SCENE-DESIGN-GUIDE.md) and draft a concise proposal covering:

1. **Scope check:** If the source document covers multiple distinct problems, ask which one(s) to focus on — never cram everything blindly into 58 seconds.
2. **Domain-original 3D metaphor & upper interactive design:** Choose a physical 3D metaphor AND a Scene 2–3 upper-band interaction fitted to this issue, with a **1-sentence rationale**. Use tracks/rails **only** when items genuinely flow, queue, split, or filter over time — the upper band is an open creative zone governed by the shared visual harmony contract.
3. **5-scene / 58-second storyboard:** Visual summary + key animated action + 2 short single-line subtitle beats (`<= 98` chars each) per scene.
4. **Single Source of Truth Data Contract:** Exact numbers, category names, ordering, and cross-scene consistency *(when applicable for numeric/categorized data: breakdowns MUST sum to totals; `0`-error categories have zero error tokens; omit unrequested priority labels)*.
5. **Exceptions / Open Questions:** Surface any ambiguity, missing value, or proposed 6-scene / >58s exception explicitly — **never guess or assume**.

> **MANDATORY STOP:** Present the Phase 1 proposal and wait for explicit user approval before generating images or code.

---

### Phase 2: 3D Diorama Asset Generation

Follow [references/IMAGE-STYLE-LOCK.md](references/IMAGE-STYLE-LOCK.md):

1. Prepend the **shared Pixar/claymation Style Lock**, the issue's 3 one-line **Continuity Anchors** (`Character`, `Before Prop`, `After Prop`), and the **Single-Shot rule** (*"Generate ONCE and return the path; never internally retry or generate a v2 variation"*) to every matching prompt — strictly **zero text, zero letters, zero numbers, zero logos, zero watermarks**. *(Never retry for minor facial/accessory variance.)*
2. Generate scene images in **staggered batches of 2** (never 5+ simultaneous calls). Never spend quota retrying for framing margins — use CSS `shiftY` instead.
3. Convert/save final images as `ai/<ISSUE_KEY|slug>/demo/assets/scene<N>-<slug>.png` (**max `1920×1080`**, never upscale smaller crisp images).
4. Visually inspect **every** image for zero text artifacts, cohesive style, and clean overlay breathing room (max 1 parent-controlled retry strictly for hard defects).
5. **On `HTTP 429` / `503`:** Present the 3 standardized options from `IMAGE-STYLE-LOCK.md` — *(recommended)* decoupled `#0f1d35` `1280×720` placeholder PNGs + continue Phases 3–4 + hand over exact Style Lock prompts & paths; wait for reset (note cooldown if reported); or wait for user-supplied assets.
6. **If no image-generation tool is available:** Present the 2 standardized options from `IMAGE-STYLE-LOCK.md` — wait for user-supplied images in `assets/`, or proceed with clean CSS/SVG illustrated diorama backgrounds. Never silently drop visuals without confirmation.

#### Phase 2b: Drop-in Asset Swap *(When User Supplies External Images)*
1. Verify all 4 quality checks on each supplied `.jpg`/`.jpeg`/`.webp`/`.png` image.
2. Convert/save as PNG (`max 1920×1080`, downscale larger sources, never upscale) at the exact target filenames and remove replaced placeholders + differently-named raw source files.
3. Re-check framing / character-head clearance, tune `shiftY` (with matching gap-free `baseScale`) if needed, start a temporary static HTTP server for targeted browser checks on swapped scenes, and stop the server afterward.

---

### Phase 3: Cinema Stage Player Generation

Follow [references/PLAYER-ARCHITECTURE.md](references/PLAYER-ARCHITECTURE.md) and output:

```
ai/<ISSUE_KEY|slug>/demo/
├── index.html
├── style.css
├── app.js
└── assets/
    ├── scene1-<slug>.png
    ├── scene2-<slug>.png
    ├── scene3-<slug>.png
    ├── scene4-<slug>.png
    └── scene5-<slug>.png
```

Key non-negotiable engineering rules:
- Virtual `1280×720` scaling stage (`ResizeObserver`, `overflow: hidden` on `html, body`) with symmetric top-right `<ISSUE_KEY>` watermark (`top: 22px; right: 34px;`).
- **Upper interactive band & harmony contract (Scenes 2 & 3):** `top: 68px; height: auto; max-height: 148px;` using the shared navy-glass surface, typography, and semantic palette tokens so any original design blends natively above unobstructed 3D subjects.
- **Conditional Flow / Track rules *(only when a track design is chosen)*:** `align-items: stretch` on `.schematic-deck` & `.deck-counters` for flush `<= 1px` counters; track-scoped `top: 50%; translate3d(x, -50%, 0)` for straight lanes (or `.deck-lane-badge { display: flex; width: fit-content; }` + exact `y` math for branching decks).
- Inline SVG **Pause** (two spaced vertical bars) and **Play** (triangle) toggled with `toggleAttribute('hidden', ...)` — never `element.hidden = ...` on SVG elements.
- Single-line subtitle bar (`white-space: nowrap; bottom: 16px;`) with `>= 20px` clearance below bottom pills, Scene 1 caption, and Scene 5 replay button.
- Deterministic `renderAtTime(t)` timeline, pre-warmed lively animations, zero-ghosting chapter jumps (centered `±0.275s` crossfade; `target === 0 ? 0 : target + 0.35`), and `window.__demoPlayer` verification handle.
- Zero `<audio>`, `<video>`, `AudioContext`, or `speechSynthesis`. Zero technical jargon.

---

### Phase 4: Browser Verification & Teardown

Follow [references/VALIDATION-CHECKLIST.md](references/VALIDATION-CHECKLIST.md):

1. Start a temporary static HTTP server serving `ai/<ISSUE_KEY|slug>/demo/`.
2. Verify in a real browser: `0` console errors, all images loaded, `0` media tags, keyframe checks across all scenes, universal upper-band harmony/containment (`bottom <= 216px`, zero clipping, deterministic scrub), conditional track/counter centering (`<= 1.5px` / `<= 1px` when used), single-line subtitles, zero-ghosting chapter pill jump, SVG Play/Pause toggling in both states, `CC` toggle, `TR / EN` toggle (if `TR+ENG`), and Data Contract parity.
3. Fix any issue found and re-verify.
4. Stop the temporary HTTP server and deliver a concise summary with clickable link to `index.html`.

---

## Quick Reference

### Default 5-Scene Timeline (`58s`)

| Scene | Range | Purpose |
|-------|-------|---------|
| `1. Problem` | `0.0 – 10.0s` | Stakeholder symptom on an authentic hero card (device, email, panel) |
| `2. Before` | `10.0 – 23.0s` | Animated old mechanism showing why the problem occurs |
| `3. Solution` | `23.0 – 36.0s` | Animated new sorting, routing, or control flow |
| `4. Comparison` | `36.0 – 49.0s` | Side-by-side 50/50 split proving before vs. after (e.g., `old ≠ actual` vs `new = actual` for counting/data issues) |
| `5. Impact` | `49.0 – 58.0s` | 3 staggered business-impact cards + Replay button |

### Localized UI Labels

| Control | Turkish (`TR`) | English (`ENG`) |
|---------|----------------|-----------------|
| Play / Pause aria-label | `Oynat` / `Duraklat` | `Play` / `Pause` |
| Restart | `Baştan Başlat (R)` | `Restart (R)` |
| Speed | `Oynatma Hızı` | `Playback Speed` |
| Chapters | `1. Problem` · `2. Eski Durum` · `3. Çözüm` · `4. Karşılaştırma` · `5. Etki` | `1. Problem` · `2. Before` · `3. Solution` · `4. Comparison` · `5. Impact` |
| Replay button | `↻ Tekrar Oynat` | `↻ Replay` |
| Captions / Fullscreen | `Altyazı (C)` / `Tam Ekran (F)` | `Captions (C)` / `Fullscreen (F)` |
| Language toggle *(only `TR+ENG`)* | `Dil Değiştir (TR / EN)` | `Switch Language (TR / EN)` |

### References

- [references/SCENE-DESIGN-GUIDE.md](references/SCENE-DESIGN-GUIDE.md) — Metaphors, jargon rules, Data Contract, subtitle budget, exception policy
- [references/IMAGE-STYLE-LOCK.md](references/IMAGE-STYLE-LOCK.md) — Shared 3D diorama style lock, framing templates, staggered generation & inspection
- [references/PLAYER-ARCHITECTURE.md](references/PLAYER-ARCHITECTURE.md) — `1280×720` scaling stage, coordinates, SVG icons, timeline engine, optional `TR / EN` toggle
- [references/VALIDATION-CHECKLIST.md](references/VALIDATION-CHECKLIST.md) — Static audit, browser keyframe matrix, quantitative checks & teardown
