# Validation Checklist

Execute **every** item in Phase 4 before reporting completion. Do not skip browser verification.

## 1. Static & Scope Audit

- [ ] Output exists under `ai/<ISSUE_KEY|slug>/demo/{index.html,style.css,app.js,assets/}` (existing unrelated demos untouched).
- [ ] *(PNG diorama mode, default)* All referenced PNGs exist in `assets/` and match scene counts (`5/5` by default, or user-approved count). Skip if user explicitly approved CSS/SVG illustrated diorama fallback.
- [ ] Zero `<audio>`, `<video>`, `AudioContext`, or `speechSynthesis` references in HTML/JS.
- [ ] Zero `fetch()` calls for local data or copy (demo opens cleanly offline via `file://`), and any optional `localStorage` access is wrapped in `try/catch`.
- [ ] Zero Unicode pause glyphs (`❚❚`) or `playIcon` text hacks; inline SVGs use `toggleAttribute('hidden', ...)`.
- [ ] Zero external runtime dependencies besides optional Google Fonts (`Inter`, `Plus Jakarta Sans`).
- [ ] Zero technical jargon in stakeholder-visible copy (audit against `SCENE-DESIGN-GUIDE.md`).
- [ ] Watermark shows **only** `<ISSUE_KEY>` (or is omitted when there is no issue key).
- [ ] **Language button check:**
  - Single-language demo (`TR` or `ENG`): **no** language switcher button exists in the DOM.
  - Bilingual demo (`TR+ENG`): compact `TR / EN` toggle sits beside `CC` and swaps 100% of visible copy cleanly.

## 2. Live Browser Verification

Start a temporary static HTTP server serving the demo directory (e.g., `python3 -m http.server <port> --directory <demo_dir>`), open it in a browser at desktop viewport (e.g., `1440×900`), and verify:

### Assets, Console & Scroll
- [ ] `0` console errors and `0` non-200 network requests.
- [ ] *(PNG diorama mode, default)* Every `<img>` reports `complete && naturalWidth > 0`. Skip if user explicitly approved CSS/SVG illustrated diorama fallback.
- [ ] Zero horizontal or vertical page scrollbars.

### Keyframe Visual Inspection (All Scenes)
Pause playback and inspect **at least 2 timestamps per animated scene** plus **1 steady frame per static/comparison/impact scene**:
- [ ] **Scene 1** (mid + late): Hero card populates smoothly, warnings/alert appear, caption card maintains `>= 20px` clearance above the subtitle bar.
- [ ] **Scene 2** (early + late): Upper interactive band is visibly active from the first second; before-state progress/symptoms read clearly; focal 3D character's head is unobstructed below the band; bottom pills maintain `>= 20px` clearance above subtitles.
- [ ] **Scene 3** (early + mid/late): Upper interactive band demonstrates the solution cleanly; category values/states match the exact **Data Contract**; operator head is unobstructed; bottom pills maintain `>= 20px` clearance above subtitles.
- [ ] **Scene 4** (settled): Compact comparison cards sit symmetrically in the upper half (`<= 280px` tall) with zero clipping, accurate before vs. after comparison parity (e.g., `old ≠ actual` vs `new = actual` when applicable), no unrequested priority labels, and a light lower-half scrim leaving the 50/50 3D split diorama bright and unobstructed underneath.
- [ ] **Scene 5** (final seconds): All 3 impact cards float cleanly in the upper twilight sky above the diorama; replay button sits `>= 20px` above the subtitle bar.

### Quantitative Layout Precision
- [ ] **Upper interactive band *(all designs)*:** Scene 2 & 3 upper component matches the Phase 1 approved design, fits cleanly inside `top: 68px; max-height: 148px` (`bottom <= 216px`), follows the shared navy-glass & semantic palette contract, has zero clipped children, leaves 3D character heads unobstructed, and updates cleanly on scrub/pause/chapter-seek (`renderAtTime(t)`).
- [ ] **Belt chip vertical centering *(when using a Flow / Track design)*:** On every horizontal track in Scenes 2 & 3, measure `|chipCenterY - trackCenterY| <= 1.5px` (target `0.0px`).
- [ ] **Flush deck & counter alignment *(when using side counters)*:** Measure `|counterTop - badgeTop| <= 1px` and `|counterBottom - trackBottom| <= 1px` (single-lane decks hug content cleanly without excess height).
- [ ] **Watermark symmetry:** Top-right `<ISSUE_KEY>` watermark aligns symmetrically with top-left badges (`top: 22px; right: 34px;`).
- [ ] **Single-line subtitles:** Every subtitle beat renders on **1 line** (`~44–50px` height) with zero wrapping or edge clipping (when `TR+ENG`, verify in **both** `TR` and `EN`).
- [ ] **Zero floating-badge clipping:** Corner badges or status pills inside interactive components stay fully inside their container bounds.

### Drop-in Asset Swap Checks *(When External Images Replaced Placeholders)*
- [ ] Zero leftover raw `.jpg`/`.jpeg`/`.webp`/`.png` drop-in sources or placeholder PNGs remain in `assets/`.
- [ ] Converted PNG dimensions are `<= 1920×1080` (no upscaled smaller assets) with crisp `16:9` framing.
- [ ] Character heads / focal props are re-checked and `shiftY` (with gap-free `baseScale`) tuned on every swapped scene; targeted browser verification passed and the temporary HTTP server was stopped.

### Interactive Controls
- [ ] **SVG Play / Pause button:**
  - While playing: two distinct separated vertical Pause bars visible, Play triangle hidden, `aria-label` is localized Pause label.
  - While paused: crisp Play triangle visible, Pause bars hidden, `aria-label` is localized Play label.
  - Clicking again resumes playback and restores Pause bars.
- [ ] **Chapter pills:** Clicking a chapter pill (e.g., `3. Solution` from Scene 2) jumps cleanly to the target scene at full opacity (`0` ghosting from the previous scene).
- [ ] **CC toggle:** Hides and restores `.subtitle-wrap` (`is-hidden`).
- [ ] **Language toggle (only when `TR+ENG`):** Clicking `TR / EN` switches `<html lang>`, signboard, cards, chips, pills, chapter buttons, subtitles, tooltips, and `aria-label`s cleanly without broken layout or wrapping.

### Data Consistency Sweep
- [ ] Sweep every scene's numbers and labels against the Phase 1 Data Contract for exact cross-scene consistency.
  - *(When applicable — numeric totals):* Total matches the exact sum of breakdowns.
  - *(When applicable — error categories):* Zero error tokens emitted for `0`-error categories.
  - *(When applicable — ranked breakdowns):* Descending order holds everywhere requested.

## 3. Teardown & Handover

- [ ] Stop the temporary local HTTP server process so no orphan background server remains.
- [ ] Report exact clickable file path (`index.html`), concise verification summary (including any fixes made during verification), and confirm no unrelated folders were modified.
