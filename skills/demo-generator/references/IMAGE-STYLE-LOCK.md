# 3D Diorama Image Style Lock

All scene backgrounds are cohesive **16:9 textless 3D miniature dioramas** stored in `assets/` (`scene1-*.png` … `scene5-*.png`). All text, signage, labels, counters, and subtitles are rendered as crisp HTML/CSS overlays so typography stays sharp and supports instant `TR` / `ENG` reuse.

## 1. Shared Style Lock Prefix

Prepend this **exact** prefix to every scene image prompt so all scenes look like frames from the same production:

> "Stylized 3D miniature diorama in charming Pixar and tactile claymation aesthetic, slightly elevated front-isometric camera angle, soft warm volumetric studio lighting, subtle tilt-shift depth of field, rich matte clay and brushed metal textures, cohesive color palette of warm cream, deep navy blue (#162A4A), coral red (#E85D5D) for problems/errors, emerald green (#18B87A) and warm gold (#F5B942) for solutions/speed, 16:9 widescreen composition, strictly NO text, NO letters, NO words, NO numbers, NO digits, NO symbols, NO logos, NO watermarks anywhere in the image."

### Continuity Anchors *(Zero-Extra-Quota Visual Thread)*

Before generating Scene 1, define three short **1-line verbatim descriptors** for the issue and paste them identically into the matching scene prompts so viewers visually connect the story across frames:

| Anchor | Reused In | What to Lock (1 line) |
|--------|-----------|----------------------|
| **`Character Anchor`** | Scenes 1–4 *(Scene 5 may show a wider team)* | Age, hair, glasses/accessories, and outfit silhouette (e.g., *"friendly young specialist with short brown hair, round glasses, navy knit vest over cream shirt"*) |
| **`Before Prop Anchor`** | Scene 2 & Scene 4 Left | Exact old-state focal prop, material, color, and count (e.g., *"weathered dark slate-navy 3-drawer metal cabinet with overflowing coral folders"*) |
| **`After Prop Anchor`** | Scene 3 & Scene 4 Right | Exact upgraded focal prop, material, color, and highlight accent (e.g., *"sleek navy-and-gold 4-drawer cabinet with a glowing emerald 4th drawer"*) |

> **Quota Guard:** Continuity Anchors are soft prompt-level guidance — **NEVER** spend quota retrying for minor facial or accessory variance. Retries remain strictly for hard defects (garbled text/digits or broken style).

## 2. Scene Framing Templates

Keep dedicated quiet space inside every generated image so HTML overlays never hide characters or focal props:

| Scene | Framing Requirement | Uncluttered Overlay Zones |
|-------|---------------------|---------------------------|
| **1. Problem** | Subject diorama on the **left-center** (desk, user, device, or counter). | Right **40–44%** pure deep navy for the interactive hero card (phone, email, panel); quiet top-left corner and bottom strip for title & subtitle. |
| **2. Before** | Problem diorama centered in the **middle-lower half**. | Top **≥ 30%** clean deep navy for signboard + upper interactive band; bottom **≥ 20%** clean dark navy for 3 summary pills + subtitle. |
| **3. Solution** | Upgraded station/gate diorama centered in the **middle-lower half** with a cheerful operator. | Top **≥ 30%** clean deep navy for signboard + upper interactive band; bottom **≥ 20%** clean dark navy for 3 summary pills + subtitle. |
| **4. Comparison** | Clean **50/50 vertical split-world** positioned in the **lower 48–50%** of the frame, divided down the exact center by a sleek glowing pillar (left: moody coral/slate problem; right: bright emerald/gold solution). | Upper **≥ 48–50%** clean uncluttered deep navy for side-by-side compact comparison cards (consistent with Scene 5), plus subtle bottom strip for the subtitle bar. |
| **5. Impact** | Uplifting golden-hour panorama in the **lower 48%** of the frame (thriving team/center, emerald & gold accents, soft bokeh sparkles). | Upper **≥ 50%** clean deep-navy twilight sky so 3 impact cards float clearly with zero overlap over buildings or characters. |

## 3. Staggered Generation, Single-Shot Quota Protection & Fallbacks

- **Single-Shot Rule (Mandatory):** Include this exact instruction in every image-generation call/subagent prompt:
  > "Generate ONCE and return the exact saved file path. Do NOT internally retry, polish, or generate a v2 variation on your own."
- **Generate in batches of 2** (never burst 5+ simultaneous calls) to avoid transient server capacity (`HTTP 503`) or quota (`HTTP 429`) errors.
- **Hard-Defect-Only Retries:** Parent-controlled retries (max 1 per image) are strictly for **hard defects** (garbled text/digits, mismatched style, broken anatomy). **NEVER** spend quota retrying just to widen top/bottom margin framing — adjust framing at zero quota cost via CSS `shiftY` (`translateY`) in `app.js`.
- **Quota / Capacity Fallback (`HTTP 429` / `503`):** Do not stall silently. Present these 3 options to the user:
  1. *(Recommended — Decoupled Flow)* Create `1280×720` deep-navy (`#0f1d35`) placeholder PNGs at the exact target filenames in `assets/`, complete Phases 3–4 immediately, and deliver copy-paste-ready Style Lock prompts + exact target paths so the user can generate the remaining images externally.
  2. Wait for the quota/capacity reset (include the remaining cooldown if reported by the error response).
  3. Pause and wait for the user to supply external images in `assets/`.
- **No Tool Available:** If the environment lacks an image-generation tool, stop and ask the user whether to proceed with (a) user-supplied images placed in `assets/` or (b) clean CSS/SVG illustrated diorama backgrounds. Never silently drop visuals without confirmation.

## 4. Post-Generation Quality Inspection & Drop-in Asset Swap

Convert generated images to PNG if needed and save them to `ai/<ISSUE_KEY|slug>/demo/assets/scene<N>-<slug>.png`. Keep target dimensions at **max `1920×1080`** (downscale larger sources such as `2688×1512` to `1920×1080`; **never upscale** smaller crisp sources such as `1344×756`). Use the platform tool available (`sips` on macOS, or ImageMagick / Pillow fallback).

Inspect **every** image visually (`read_file` / image viewer) against all 4 checks before moving to Phase 3:
1. **Zero text/artifacts:** No garbled letters, clock digits, brand logos, or watermarks.
2. **Cohesive style & palette:** Matches the other scenes' lighting, clay texture, and navy/cream/coral/emerald/gold palette.
3. **Clear subject framing:** Focal character/prop fits cleanly inside the safe area so upper interactive bands (`y <= 216px` on `720px` canvas) will not cover heads or key details.
4. **Resolution & aspect ratio:** Crisp landscape `16:9` composition with no white borders or letterboxing.

If an image fails check 1 or 2, regenerate it once with a tighter prompt before proceeding. If a focal subject sits slightly too high on Scene 2 or Scene 3, record a small vertical shift (`shiftY = 18–42px`) to apply inside `app.js` instead of regenerating: pair it with a gap-free `baseScale >= 1 + (2 * shiftY) / 720` at center origin (e.g., `1.06` for `18px`, `1.12` for `42px`) — or `transform-origin: center bottom` with `scale(1.06)` — composed with the Ken Burns zoom as specified in `PLAYER-ARCHITECTURE.md`.

### Drop-in Asset Swap Checklist (When User Supplies External `.jpg`/`.jpeg`/`.webp`/`.png`)
1. Run the 4 quality checks above on every supplied image.
2. Convert/save each as PNG (**max `1920×1080`**, downscale larger sources, never upscale smaller ones) at the exact target filename `assets/scene<N>-<slug>.png`.
3. Delete replaced placeholder PNGs and any differently-named raw `.jpg`/`.jpeg`/`.webp`/`.png` drop-in source files so `assets/` stays clean.
4. Re-inspect framing and tune `shiftY` / card spacing in `app.js` & `style.css` (placeholders cannot reveal character-head positions).
5. Start a temporary static HTTP server to run targeted browser verification on every swapped scene, then stop the temporary server before reporting completion.
