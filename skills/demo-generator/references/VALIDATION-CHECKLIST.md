# Validation Checklist

Execute **every** item in Phase 4 before reporting completion. Do not skip browser verification.

## 1. Static & Scope Audit

- [ ] Output exists under `ai/<ISSUE_KEY|slug>/demo/{index.html,style.css,app.js,voiceover-script.md,assets/}` with `assets/audio/audio-manifest.js` initialized empty and loaded before `app.js` (existing unrelated demos untouched).
- [ ] *(PNG diorama mode, default)* All referenced PNGs exist in `assets/` and match scene counts (`5/5` by default, or user-approved count). Skip if user explicitly approved CSS/SVG illustrated diorama fallback.
- [ ] Zero `<video>`, `MediaRecorder`, `getDisplayMedia`, `CropTarget`, or `speechSynthesis` references in HTML/JS (no in-browser `Record` button).
- [ ] Zero `fetch()` calls for local data, copy, or audio probing (demo opens cleanly offline via `file://`), and any optional `localStorage` access is wrapped in `try/catch`.
- [ ] Zero `#voiceStartOverlay` / blurred click-to-unlock overlay in HTML/CSS/JS.
- [ ] `#btnMute` carries the `hidden` attribute by default in `index.html` initialized muted (`#iconVolOff` visible, `#iconVolOn` hidden); `#btnPlayPause` defaults paused (`#iconPlay` visible, `#iconPause` hidden); `#btnCaptions` defaults OFF (no `.is-on`, `.subtitle-wrap.is-hidden`); paired with `.ctrl-btn[hidden] { display: none; }` and `.ctrl-btn svg[hidden] { display: none; }`.
- [ ] `app.js` initializes `isPlaying = false`, `captionsOn = false`, and `isMuted = true`.
- [ ] **1-to-1 Subtitle ↔ Voiceover parity:** Every scene paragraph in `voiceover-script.md` equals `Beat 1 + " " + Beat 2` in `app.js` character-for-character (for active language(s)).
- [ ] Zero Unicode pause glyphs (`❚❚`) or `playIcon` text hacks; inline SVGs for Play/Pause and Mute use `toggleAttribute('hidden', ...)`.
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
> **Note:** After confirming `CC` defaults OFF on initial load, temporarily toggle `CC` ON (`#btnCaptions` / `C`) before measuring single-line subtitle height (`~44–50px`) and `>= 20px` bottom clearances across scenes.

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

### Silent-First & No-Autoplay Readiness
- [ ] Initial load stays **paused** at `00:00` (time does not advance after ~1.5s), Scene 1 hero card is crisp (`opacity: 1`), zero `#voiceStartOverlay`, `CC` is OFF (`.subtitle-wrap.is-hidden`).
- [ ] When `audio-manifest.js` is empty for the active language: `0` audio `404` requests, `#btnMute` remains hidden (`hasAudio === false`), base duration stays `58s` (or approved exception), and playback runs smoothly without errors.

### Drop-in Voiceover Checks *(Phase 4b — Only When User Supplies Audio)*
- [ ] `scripts/split-narration.py` exited `0`; duration sum of `scene1..N.wav` matches `narration.wav` (`< 0.001s` delta); `assets/audio/audio-manifest.js` lists the generated slices; source `narration.wav` remains intact.
- [ ] Zero pre-fade interior cut-boundary RMS warnings (`< 5%` of max RMS on every interior `100ms` edge), and at least one interior slice (e.g., `scene2.wav`) was spot-checked for clean word boundaries and exact match with `voiceover-script.md` / subtitles.
- [ ] In the live browser: `#btnMute` is visible and **muted by default** (`hasAudio === true`, `#iconVolOff` visible, localized Unmute label), opens **paused** at `00:00` with stretched duration (`>= baseDur`), clicking Play starts playback muted, `M` unmutes/mutes without pausing timeline (updating SVG icons via `toggleAttribute('hidden', ...)`), `audio.playbackRate` matches speed (`0.75x / 1x / 1.25x`), paused chapter jump starts speech cleanly at `0.0s` on next Play, and `0` console errors occur.
- [ ] *(Bilingual `TR+ENG` only)* Switching `TR / EN` swaps to the matching `assets/audio/{tr,en}/` bank, updates duration, preserves paused/playing state (no surprise autoplay), and hides `#btnMute` cleanly if the sibling language folder is empty.

### Interactive Controls
- [ ] **SVG Play / Pause button:**
  - Defaults paused: crisp Play triangle visible, Pause bars hidden, `aria-label` is localized Play label.
  - While playing: two distinct separated vertical Pause bars visible, Play triangle hidden, `aria-label` is localized Pause label.
  - Clicking again pauses and restores Play triangle.
- [ ] **Restart (`R`):** Rewinds to `00:00` and **stays paused** until Play is pressed.
- [ ] **Chapter pills:** Clicking a chapter pill (e.g., `3. Solution` from Scene 2) jumps cleanly to the target scene at full opacity (`0` ghosting) and **stays paused** until Play is pressed.
- [ ] **CC toggle:** Starts OFF (`.subtitle-wrap.is-hidden`); clicking reveals and hides `.subtitle-wrap` cleanly.
- [ ] **Language toggle (only when `TR+ENG`):** Clicking `TR / EN` switches `<html lang>`, signboard, cards, chips, pills, chapter buttons, subtitles, tooltips, and `aria-label`s cleanly without broken layout or wrapping.

### Data Consistency Sweep
- [ ] Sweep every scene's numbers and labels against the Phase 1 Data Contract for exact cross-scene consistency.
  - *(When applicable — numeric totals):* Total matches the exact sum of breakdowns.
  - *(When applicable — error categories):* Zero error tokens emitted for `0`-error categories.
  - *(When applicable — ranked breakdowns):* Descending order holds everywhere requested.

## 3. Teardown & Handover

- [ ] Stop the temporary local HTTP server process so no orphan background server remains.
- [ ] Report exact clickable file path (`index.html`), concise verification summary (including any fixes made during verification), and confirm no unrelated folders were modified.
