# Player Architecture & Engineering Rules

All demos use a zero-install, silent-first, voiceover-ready 16:9 cinema stage (`index.html`, `style.css`, `app.js`, `voiceover-script.md`, `assets/*.png`, and optional `assets/audio/`) that opens directly in any modern desktop browser (`file://` or static server). In-browser video recording is intentionally omitted.

## 1. Virtual 1280×720 Scaling Stage

- Lock `html, body { width: 100%; height: 100%; overflow: hidden; }` — zero page scrolling.
- Render all scenes inside a fixed `1280px × 720px` `.stage-canvas` centered in a flexible `.cinema-viewport`.
- Compute uniform scale via `ResizeObserver` + `resize` + `fullscreenchange`:
  ```js
  const rect = viewport.getBoundingClientRect();
  const scale = Math.min(Math.max(320, rect.width - 32) / 1280, Math.max(180, rect.height - 20) / 720);
  stage.style.transform = `scale(${scale.toFixed(4)})`;
  ```
- This guarantees pixel-accurate overlay alignment across `1280×720`, `1440×900`, `1920×1080`, and fullscreen.
- **`file://` & Offline Safety:** Keep all scene config and `COPY` dictionaries inline inside `app.js` — **never** use `fetch()` for local JSON/text (blocked by CORS on `file://`). Always include system font fallbacks (`'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif`) and wrap any optional `localStorage` access in `try/catch`.

## 2. Standard Safe Coordinates (`1280×720` Canvas)

| Element | Standard Position | Rule |
|---------|-------------------|------|
| Top-left badges (Scene 1) | `top: 22px; left: 34px;` | Chapter pill + optional `<ISSUE_KEY>` badge (omit key badge when only a slug exists) |
| Top-right watermark | `top: 22px; right: 34px;` | Exact mirror of top-left badges; render on Scenes 2–5 **only** if `<ISSUE_KEY>` exists (hidden on Scene 1 to avoid duplicating `<ISSUE_KEY>` in both top corners; omit completely when no issue key exists; never hardcode org names or "pilot") |
| Top signboard (Scenes 2–5) | `top: 14px; left: 50%;` | Crisp `wood-sign` style (`font-size: 19px; padding: 8px 24px;`) |
| Upper interactive band (Scenes 2–3) | `top: 68px; left: 56px; right: 56px; height: auto; max-height: 148px;` | Open creative slot keeping `y >= 225px` clear for 3D diorama subjects regardless of visual design |
| Scene 4 split comparison cards | `top: 76px; left: 42px; right: 42px; max-height: 270px; gap: 34px;` | Compact cards sit in the upper half with a light lower-half scrim (`rgba(..., <= 0.22)`) so both 50/50 3D scenes stay bright and unobstructed underneath |
| Bottom 3 summary pills (Scenes 2–3) | `bottom: 88px;` | `>= 20px` above single-line subtitle bar |
| Scene 1 caption card | `left: 34px; bottom: 92px; width: 404–416px;` | `>= 20px` above single-line subtitle bar |
| Scene 5 replay button | `left: 50%; bottom: 88px;` | Appears ~1.8s before end (`>= 20px` above single-line subtitle bar; `pointer-events: none` until visible) |
| Single-line subtitle bar | `left: 50%; bottom: 16px; max-width: 1180px;` | `font-size: 17.5px; white-space: nowrap; height: ~44–48px (<= 50px);` |

## 3. Upper Interactive Band: Harmony Contract & Conditional Track Rules

### Visual Harmony Contract *(Mandatory for ALL Scene 2 & 3 Designs)*
Every original interactive component placed in the Scene 2–3 upper band must feel natively built into the series template:
- **Container Surface:** Translucent deep-navy glass (`rgba(13, 25, 46, 0.88–0.90)`), `backdrop-filter: blur(12–14px)`, `border-radius: 16–18px`, subtle polarity-tinted border (coral for Scene 2 Before; emerald or gold for Scene 3 Solution).
- **Typography & Palette:** Reuse `'Plus Jakarta Sans', 'Inter'` with `font-variant-numeric: tabular-nums` on numbers, and the semantic tokens (`#E85D5D` problem/error, `#18B87A` solved/healthy, `#F5B942` active control/highlight, `#FDF6E9` cream text).
- **Spatial Bounds:** Stay cleanly between `wood-sign` (`top: 14px`) and the 3D diorama (`y >= 225px`) using `height: auto; max-height: 148px;` with zero internal overflow or clipped children.
- **Deterministic Motion:** Drive every state change, highlight, reveal, or animation strictly from `renderAtTime(t)` (supports scrub, pause, speed, and chapter-seek) and start visibly active from frame 1 (no empty frozen start).

### When Using a Flow / Track Design *(Proven Rules — Optional)*
Apply these proven rules **only** when the issue genuinely involves time-based flow, queuing, routing, or filtering over tracks (do NOT force tracks onto non-flow topics):

- **Flush Deck & Counter Alignment:** Use `align-items: stretch` on both `.schematic-deck` and `.deck-counters` (never `align-items: center`), and let single-lane decks hug content (`deckInnerHeight === badge + gap + track`) instead of forcing `144px`, so side counter cards align flush (`0.0px`) with lane badge top and track bottom.
- **Primary Chip Centering (straight single or parallel lanes):** Nest `.belt-chip` directly inside `.deck-track` with `position: absolute; top: 50%; left: 0; transform: translate3d(x, -50%, 0);`. This guarantees **structural `0.0px` vertical centering** independent of badge height, font metrics, or padding.
- **Branching Decks (chips crossing vertically between lanes):** Set `.deck-lane-badge { display: flex; width: fit-content; height: 21px; margin-bottom: 5px; }` (avoiding `inline-flex` phantom line-box drift) and calculate exact `y`:
  ```
  trackTop    = laneTop + badgeHeight (21) + badgeMarginBottom (5)
  trackCenter = trackTop + (trackHeight / 2)
  chipTopY    = trackCenter - (chipHeight / 2)
  ```
- **Corner Badge Headroom:** Give belt containers generous top clearance when chips carry floating corner badges (e.g., queue rank `#6`), so badges never clip against `overflow: hidden`.

## 4. Inline SVG Play/Pause & Mute Icons (No Unicode Glyphs)

Unicode pause characters (`❚❚`) often render too tightly in system fonts and look like a solid Stop square (`■`). Use crisp inline SVGs inside `#btnPlayPause` (and similarly inside the conditional `#btnMute` button):

```html
<button type="button" class="ctrl-btn ctrl-play" id="btnPlayPause" aria-label="Play">
  <svg id="iconPause" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" hidden>
    <rect x="5" y="4" width="4.5" height="16" rx="1.5"></rect>
    <rect x="14.5" y="4" width="4.5" height="16" rx="1.5"></rect>
  </svg>
  <svg id="iconPlay" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M7 4.8v14.4a1 1 0 0 0 1.52.85l11.6-7.2a1 1 0 0 0 0-1.7L8.52 3.95A1 1 0 0 0 7 4.8z"></path>
  </svg>
</button>
```

> **Critical SVG DOM Rule:** Always toggle visibility with **`toggleAttribute('hidden', ...)`**, NOT `element.hidden = ...` (strict `SVGElement` implementations do not map the `.hidden` IDL property to the DOM attribute). Pair with `.ctrl-btn[hidden] { display: none; }` and `.ctrl-btn svg[hidden] { display: none; }` in CSS so `display: inline-flex` never overrides `[hidden]`.

```js
el.iconPause.toggleAttribute('hidden', !isPlaying);
el.iconPlay.toggleAttribute('hidden', isPlaying);
el.btnPlayPause.setAttribute('aria-label', isPlaying ? labels.pause : labels.play);
```

## 5. Bottom Control Bar & Deterministic Timeline

Docked directly below `.cinema-viewport` (never overlapping the `16:9` stage):
- **Left:** Play/Pause SVG button (`Space`), Restart (`R`), `MM:SS / MM:SS` readout.
- **Center:** Clickable chapter pills (`1. Problem`, `2. Before`, `3. Solution`, `4. Comparison`, `5. Impact`).
- **Right:** **Conditional Mute icon (`M`, hidden when silent; visible and muted by default when active language has audio)**, Speed cycle (`0.75x / 1x / 1.25x`), `CC` captions toggle (`C`, **OFF by default**), **conditional `TR / EN` button (ONLY when `TR+ENG` is requested)**, Fullscreen (`F`). **Never** render an in-browser `Record` button or include `MediaRecorder` / `getDisplayMedia` capture code.
- **Top edge of bar:** Interactive pointer-draggable scrubber with subtle chapter tick dividers (`aria-valuemin`, `aria-valuemax`, `aria-valuenow`).
- **Arrow keys:** `←` / `→` jump `-5s` / `+5s`. Clicking the stage toggles play/pause (ignoring `#btnReplay`).

### Timeline Engine Rules (`app.js`)
- **No autoplay & default-off flags:** Initialize `isPlaying = false`, `captionsOn = false` (`.subtitle-wrap.is-hidden`, `#btnCaptions` without `.is-on`, `#btnPlayPause` showing `#iconPlay` with localized Play label), and `isMuted = true`. **Never** render `#voiceStartOverlay` or a blurred click-to-unlock overlay — clicking Play, `Space`, or the stage naturally satisfies browser autoplay unlock.
- **Crisp opening frame at `00:00`:** Render Scene 1's hero card fully visible and sharp (`opacity: 1; translateY(0)`) at `t = 0` so the paused opening state is presentation-ready before Play is clicked.
- Drive **every** animation purely as a deterministic function of `currentTime` inside `renderAtTime(t)` (`0.0` to `TOTAL_DURATION`).
- Apply a `0.55s` smooth crossfade **centered on each scene boundary** (`halfFade = 0.275s`, spanning `[boundary - 0.275, boundary + 0.275]`).
- Apply subtle Ken Burns zoom (`baseScale → baseScale + 0.055`, with `baseScale = 1.0` when `shiftY = 0`) on active background images. When applying a downward vertical framing shift (`shiftY > 0` px on the `720px` canvas), set `baseScale >= 1 + (2 * shiftY) / 720` with default center origin (e.g., `1.06` for `18px`, `1.12` for `42px`) — or use `transform-origin: center bottom` with `baseScale >= 1 + shiftY / 720` — and compose `translateY(${shiftY}px) scale(${currentScale})` inside `renderAtTime(t)` so no top-edge gap ever appears.
- **Paused Restart, zero-ghosting chapter jumps & end-of-timeline Play:**
  - Define `seek(t, { chapterStart = false } = {})`: **every** `seek` resets `pendingChapterAudioStart = chapterStart` (so manual scrubbing, `←`/`→` jumps, `TR / EN` switches, and programmatic `window.__demoPlayer.seek()` all clear it automatically).
  - `Restart` (`#btnRestart` / `R`): call `pause(); seek(0, { chapterStart: true });` — rewinds to `00:00` and **waits paused** (do NOT autoplay).
  - Chapter pills: because the crossfade ends at `start + 0.275`, call `pause(); seek(start === 0 ? 0 : start + 0.35, { chapterStart: true });` — lands at `opacity: 1` with zero ghosting and **waits paused** until the user explicitly presses Play / `Space` / Stage click.
  - Reaching `currentTime >= TOTAL_DURATION` calls `pause()` (restoring `#iconPlay`); pressing Play / `Space` while at the end rewinds and replays (`seek(0, { chapterStart: true }); play();`), matching Scene 5's explicit `#btnReplay` (`↻ Replay` / `↻ Tekrar Oynat`).
- **Proportional 1-to-1 subtitle split:** Store each scene's subtitles as `{ beats: [beat1, beat2] }` matching `voiceover-script.md` character-for-character. Compute `const totalLen = beat1.length + beat2.length; const splitRatio = totalLen > 0 ? beat1.length / totalLen : 0.5;` and compare active playback position `(hasAudio && isPlaying && activeAudio && !activeAudio.paused ? activeAudio.currentTime : localTime)` against `speechDur * splitRatio` (where `speechDur` falls back to `scene.dur` when silent or metadata is not ready), so paused scrubbing, tail-pad frames, and chapter-jump `+0.35s` visual leads never switch to beat 2 early.
- **Inactive scene pointer isolation:** Set `pointer-events: none` on inactive scenes so hidden layers never intercept clicks (such as Scene 5's Replay button).
- **Tab-switch delta clamping:** Clamp the `requestAnimationFrame` delta (`Math.min(dt, 0.1)`) so switching browser tabs never causes sudden multi-second timeline jumps.
- **Pre-warmed lively motion:** Never let a conveyor, queue, or sorting deck look empty or frozen at scene entry; pre-populate moving items behind the scene start so active queues feel full and unmistakably alive from frame 1.
- Wrap all JS inside a `'use strict'` IIFE using `const`/`let`, zero `MediaRecorder` / `getDisplayMedia` / `<video>` / `speechSynthesis` APIs, and expose a tiny verification handle:
  ```js
  window.__demoPlayer = {
    seek, play, pause, setSpeed,
    getState: () => ({
      currentTime: Number(currentTime.toFixed(2)),
      isPlaying,
      speed,
      captionsOn,
      hasAudio,
      isMuted,
      duration: TOTAL_DURATION
    })
  };
  ```
  *(When `TR+ENG` is enabled, include `lang` and `setLanguage` on `window.__demoPlayer`.)*

## 6. Single-Language Default vs. Optional `TR+ENG` Toggle

- **Single language (`TR` or `ENG`, default):** Write the UI cleanly in the chosen language. Do **NOT** render a language switcher button anywhere in the UI.
- **Bilingual (`TR+ENG`, only when explicitly requested):**
  - Output into the **same single directory** `ai/<ISSUE_KEY|slug>/demo/` (no duplicate `tr/` and `en/` folders needed because all 3D diorama PNGs are textless!).
  - Render a compact `TR / EN` button next to `CC` in the bottom-right control bar (styled identically to `.ctrl-text`).
  - Store **all** translatable text in a structured `COPY = { tr: { ... }, en: { ... } }` dictionary and update every visible node on click: `<html lang>`, `<title>`, badges, signboards, cards, pills, animated chip labels, subtitles, chapter buttons, tooltips, replay button, and `aria-label`s.
  - Default initial language to the user's primary prompt language (or ask in Phase 0 if ambiguous).

## 7. Optional Drop-in Voiceover Engine (`file://`-Safe, Zero-404)

Every player ships silent-first with zero audio UI when `assets/audio/` is empty, while remaining ready to activate voiceover automatically once `scene1..N.wav` files exist and are listed in `assets/audio/audio-manifest.js`:

- **Manifest-gated zero-404 loading:**
  - Phase 3 always creates `assets/audio/audio-manifest.js` initialized empty (`window.__AUDIO_MANIFEST = { default: [] };` for single-language, or `{ tr: [], en: [] };` for `TR+ENG`) and loads `<script src="assets/audio/audio-manifest.js"></script>` right before `app.js`.
  - `app.js` reads the active list from `window.__AUDIO_MANIFEST` (`manifest[lang]` for `TR+ENG`, else `manifest.default || []`) and ONLY instantiates `new Audio('assets/audio/' + entry)` (`preload = 'metadata'`) for listed entries. Silent demos make **0 audio requests, 0 `404`s, and 0 console errors** over both `file://` and HTTP, with zero `fetch()` calls.
  - Running `scripts/split-narration.py` updates `audio-manifest.js` automatically (merging sibling keys for `TR+ENG`) with zero manual edits to `index.html`, `style.css`, or `app.js`.
- **Audio folder resolution:**
  - Single-language demo (`TR` or `ENG`): `assets/audio/scene1..N.wav` (listed under `"default"`).
  - Bilingual demo (`TR+ENG`): `assets/audio/<lang>/scene1..N.wav` (listed under `"tr"` and `"en"` independently).
- **Duration stretching & `toVirtualTime(t)`:**
  - Keep `BASE_SCENES` (`58s`) untouched as the canonical animation timeline.
  - When a scene has loaded audio, stretch its displayed duration to `Math.max(baseDur, audioDur + AUDIO_TAIL_PAD)` (`AUDIO_TAIL_PAD = 0.55s`), rebuild scrubber ticks, `aria-valuemax`, chapter `data-start` positions, and `TOTAL_DURATION`.
  - Map playback time back to `BASE_SCENES` virtual time inside `toVirtualTime(t)` so existing keyframes, counters, and subtitles stay synchronized without rewriting animation code.
- **Playback Sync Contract:**
  - **Speed sync:** Apply `audio.playbackRate = speed` inside `setSpeed()` and whenever a clip starts playing so `0.75x / 1x / 1.25x` stays locked with visuals.
  - **Chapter jump (`+0.35s`) vs. audio start:** Visuals jump paused via `seek(start === 0 ? 0 : start + 0.35, { chapterStart: true })` to clear the centered `±0.275s` crossfade while setting `pendingChapterAudioStart = true`. On the subsequent `play()`, consume `pendingChapterAudioStart` (reset to `false`) to start destination scene audio cleanly at `0.0s` (never slicing off the first `350ms` of speech). Any non-chapter `seek(t)` — scrubber drag, `←`/`→` arrow keys, `TR / EN` switch, or programmatic `window.__demoPlayer.seek()` — clears `pendingChapterAudioStart = false` automatically. `AUDIO_TAIL_PAD = 0.55s` absorbs the visual lead cleanly.
  - **Scrub / Seek / Replay / Tail-pad bounds:** On any `seek(t)`, pause and reset non-active scene audio; compute `localTime = t - scene.start` (or `0` when `forceZeroStart` is true), never call `audio.play()` when `localTime >= audio.duration` (inside the tail pad), and never start audio while `isPlaying === false` (paused scrubbing remains silent until Play resumes).
  - **Cross-browser unlock & promise safety:** Wrap every `audio.play()` call with `.catch(() => {})` so blocked transitions never emit unhandled rejection console errors, and always assign `audio.muted = isMuted` when starting a scene clip. During the first user Play or Unmute gesture, run one-time priming per loaded audio bank (`audioPrimed = true`, reset on `TR / EN` switch) — or reuse a single `Audio` element (swapping `src`) — so Safari/WebKit never blocks later scene transitions triggered inside `requestAnimationFrame`. When priming sibling `Audio` elements, skip `activeSceneIdx` and **never** call `pause()` synchronously; wait for `play()` to resolve first and restore `audio.muted` in `.finally()`:
    ```js
    if (idx !== activeSceneIdx) {
      audio.muted = true;
      audio.play()
        .then(() => {
          if (idx !== activeSceneIdx) {
            audio.pause();
            audio.currentTime = 0;
          }
        })
        .catch(() => {})
        .finally(() => {
          audio.muted = isMuted;
        });
    }
    ```
  - **Default-muted audio & Mute (`M`):** Initialize `isMuted = true` even when audio exists so speakers stay quiet until the presenter explicitly turns sound on. While playing muted, keep `audio` running muted in sync (`audio.muted = true`, never pausing) so unmuting mid-presentation joins instantly without timeline jump. Mute toggles `isMuted`, updates Mute SVG icons via `toggleAttribute('hidden', ...)`, and flips localized `aria-label` (`Mute (M)` / `Unmute (M)` or `Sesi Kapat (M)` / `Sesi Aç (M)`).
- **Hidden-by-default audio button:**
  - Render `#btnMute` (inline SVG speaker/muted icon bound to `M`) with the `hidden` attribute in `index.html`, initialized in its muted visual state (`#iconVolOff` visible, `#iconVolOn` hidden, localized Unmute label). Do **not** render `#voiceStartOverlay`.
  - Reveal `#btnMute` **only** when the active language has listed and loaded at least one scene audio file (keeping `isPlaying = false` on load so the presenter controls start explicitly via Play / `Space` / Stage click).
- **Bilingual (`TR+ENG`) language switching:**
  - On `TR / EN` click: pause and reset any currently playing audio, clear `pendingChapterAudioStart = false` and `audioPrimed = false`, swap to the target language's audio bank from `window.__AUDIO_MANIFEST[lang]`, recompute `SCENES` / `TOTAL_DURATION`, update subtitle/copy text, **preserve current `isPlaying` state** (never autoplaying if paused), and hide `#btnMute` gracefully if the target language list is empty.
- **No in-browser video capture:** Never bundle `getDisplayMedia`, `MediaRecorder`, `CropTarget`, or recording-mode CSS; recording stays outside the player.
