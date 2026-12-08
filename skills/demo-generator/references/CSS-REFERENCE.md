# CSS Reference

Complete CSS variable system and shared component styles for all demos. Issue-specific hero visual CSS is documented in [HERO-VISUALS.md](HERO-VISUALS.md).

---

## CSS Variables — Dark Theme (Default)

```css
:root {
    --bg:           #060b18;
    --bg-card:      #0d1425;
    --bg-elevated:  #131c33;
    --bg-surface:   #1a2540;

    --border:       #1e2d4a;
    --border-light: #2a3f65;

    --text:         #e0e7f1;
    --text-muted:   #7b8fad;
    --text-heading: #f0f4f8;
    --text-dim:     #4a5f80;

    --green:        #34d399;
    --green-glow:   rgba(52, 211, 153, 0.28);
    --green-muted:  rgba(52, 211, 153, 0.12);

    --red:          #f87171;
    --red-glow:     rgba(248, 113, 113, 0.25);
    --red-muted:    rgba(248, 113, 113, 0.10);

    --amber:        #fbbf24;
    --amber-glow:   rgba(251, 191, 36, 0.25);
    --amber-muted:  rgba(251, 191, 36, 0.10);

    --blue:         #60a5fa;
    --blue-glow:    rgba(96, 165, 250, 0.25);
    --blue-muted:   rgba(96, 165, 250, 0.10);

    --purple:       #a78bfa;
    --purple-glow:  rgba(167, 139, 250, 0.20);

    --cyan:         #22d3ee;

    --radius-sm:   6px;
    --radius-md:   12px;
    --radius-lg:   16px;
    --radius-xl:   24px;
    --radius-full: 9999px;

    --font:      'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    --font-mono: 'Courier New', 'Menlo', monospace;
}
```

---

## Light Theme Override

```css
body.theme-light {
    --bg:           #f0f4f8;
    --bg-card:      #ffffff;
    --bg-elevated:  #e8eef5;
    --bg-surface:   #dde6f0;
    --border:       #c8d6e5;
    --border-light: #a8bdd0;
    --text:         #1e2d40;
    --text-muted:   #5a7a9a;
    --text-heading: #0f1e2e;
    --text-dim:     #8aa0b8;
}

body.theme-light::before {
    background:
        radial-gradient(ellipse at 20% 15%, rgba(96, 165, 250, 0.07) 0%, transparent 55%),
        radial-gradient(ellipse at 80% 85%, rgba(52, 211, 153, 0.05) 0%, transparent 55%);
}

body.theme-light .topnav {
    background: rgba(240, 244, 248, 0.90);
}
```

---

## Base Reset

```css
*, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
html { font-size: 16px; scroll-behavior: smooth; }

body {
    font-family: var(--font);
    background: var(--bg);
    color: var(--text);
    line-height: 1.6;
    min-height: 100vh;
    overflow-x: hidden;
}

body::before {
    content: '';
    position: fixed;
    inset: 0;
    background:
        radial-gradient(ellipse at 20% 10%, rgba(96, 165, 250, 0.06) 0%, transparent 50%),
        radial-gradient(ellipse at 80% 90%, rgba(52, 211, 153, 0.04) 0%, transparent 50%),
        radial-gradient(ellipse at 50% 50%, rgba(167, 139, 250, 0.03) 0%, transparent 60%);
    pointer-events: none;
    z-index: 0;
}
```

---

## Top Navigation

```css
.topnav {
    position: sticky;
    top: 0;
    z-index: 100;
    background: rgba(6, 11, 24, 0.88);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border-bottom: 1px solid var(--border);
}

.nav-inner {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0.75rem 2.5rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.nav-badge {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    color: var(--text-muted);
}

.nav-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--green);
    animation: blink 2s ease-in-out infinite;
}

/* Nav state toggle */
.nav-state-toggle {
    display: inline-flex;
    background: var(--bg-elevated);
    border: 1px solid var(--border);
    border-radius: var(--radius-full);
    padding: 3px;
    gap: 3px;
}

.nstbtn {
    padding: 0.3rem 0.85rem;
    border-radius: var(--radius-full);
    border: none;
    background: transparent;
    color: var(--text-muted);
    font-size: 0.72rem;
    font-weight: 700;
    font-family: var(--font);
    cursor: pointer;
    transition: all 0.22s ease;
    white-space: nowrap;
    letter-spacing: 0.2px;
}

.nstbtn.active { color: #fff; }

.nstbtn-before.active {
    background: linear-gradient(135deg, #b91c1c, #d97706);
    box-shadow: 0 0 10px var(--red-glow);
}

.nstbtn-after.active {
    background: linear-gradient(135deg, #059669, #0891b2);
    box-shadow: 0 0 10px var(--green-glow);
}

/* Theme toggle */
.theme-toggle {
    width: 38px;
    height: 38px;
    border-radius: var(--radius-full);
    border: 1.5px solid var(--border-light);
    background: var(--bg-card);
    font-size: 0.95rem;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
    box-shadow: 0 2px 8px rgba(0,0,0,0.3);
}

.theme-toggle:hover {
    transform: scale(1.1);
    border-color: var(--blue);
    box-shadow: 0 0 14px var(--blue-glow);
}
```

---

## Section Shell (shared by Story, Root Cause, Impact)

```css
.sec-inner {
    position: relative;
    z-index: 1;
    max-width: 1200px;
    margin: 0 auto;
    padding: 6rem 2.5rem;
}

.sec-eyebrow {
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 3px;
    text-transform: uppercase;
    color: var(--blue);
    margin-bottom: 0.75rem;
}

.sec-title {
    font-size: clamp(1.75rem, 3.5vw, 2.6rem);
    font-weight: 800;
    color: var(--text-heading);
    letter-spacing: -0.5px;
    line-height: 1.15;
    margin-bottom: 1.25rem;
}

.sec-sub {
    font-size: 1rem;
    color: var(--text-muted);
    max-width: 680px;
    line-height: 1.7;
    margin-bottom: 3rem;
}
```

---

## Hero Section

```css
.section-hero {
    position: relative;
    z-index: 1;
    min-height: calc(100vh - 60px);
    display: flex;
    align-items: center;
}

.hero-layout {
    max-width: 1200px;
    margin: 0 auto;
    padding: 5rem 2.5rem;
    display: grid;
    grid-template-columns: 1fr 420px;  /* Adjust right column for visual type */
    gap: 4rem;
    align-items: center;
}

.eyebrow {
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 3px;
    text-transform: uppercase;
    color: var(--text-dim);
    margin-bottom: 1rem;
}

.hero-title {
    font-size: clamp(2rem, 4vw, 3.2rem);
    font-weight: 900;
    line-height: 1.1;
    letter-spacing: -1px;
    color: var(--text-heading);
    margin-bottom: 1.25rem;
}

.title-accent {
    background: linear-gradient(135deg, var(--red) 0%, var(--amber) 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    transition: all 0.6s ease;
}

.title-accent.fixed {
    background: linear-gradient(135deg, var(--green) 0%, var(--cyan) 100%);
    -webkit-background-clip: text;
    background-clip: text;
}

.hero-sub {
    font-size: 1.05rem;
    color: var(--text-muted);
    line-height: 1.7;
    max-width: 480px;
    margin-bottom: 2rem;
}

/* Silent callout */
.silent-callout {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
    padding: 0.65rem 1rem;
    background: var(--amber-muted);
    border: 1px solid rgba(251, 191, 36, 0.2);
    border-radius: var(--radius-md);
    max-width: 440px;
    transition: all 0.4s ease;
}

.silent-callout.callout-good {
    background: var(--green-muted);
    border-color: rgba(52, 211, 153, 0.25);
}

.sc-icon { font-size: 1.1rem; flex-shrink: 0; margin-top: 0.05rem; }

.sc-text {
    font-size: 0.8rem;
    color: var(--amber);
    line-height: 1.4;
    transition: color 0.4s;
}

.callout-good .sc-text { color: var(--green); }

.hero-visual {
    display: flex;
    justify-content: center;
    align-items: center;
}
```

---

## Story Section

```css
.section-story {
    position: relative;
    z-index: 1;
    border-top: 1px solid var(--border);
}

.story-track {
    display: flex;
    align-items: stretch;
    gap: 0;
    margin-top: 1rem;
}

.sstep {
    flex: 1;
    padding: 2rem 1.5rem;
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: var(--radius-xl);
    display: flex;
    flex-direction: column;
    gap: 1rem;
    transition: all 0.3s;
}

.sstep:hover {
    transform: translateY(-3px);
    border-color: var(--border-light);
}

.sstep-num {
    font-size: 0.65rem;
    font-weight: 800;
    letter-spacing: 2px;
    color: var(--text-dim);
}

.sstep-icon-wrap {
    width: 52px;
    height: 52px;
    border-radius: var(--radius-lg);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.6rem;
}

.sstep-ok   { background: var(--green-muted); }
.sstep-warn { background: var(--amber-muted); }
.sstep-bad  { background: var(--red-muted);   }
.sstep-good { background: var(--green-muted); }

.sstep-content h3 {
    font-size: 0.95rem;
    font-weight: 700;
    color: var(--text-heading);
    margin-bottom: 0.4rem;
}

.sstep-content p {
    font-size: 0.82rem;
    color: var(--text-muted);
    line-height: 1.6;
}

.sstep-content p strong { color: var(--text); }

.sstep-connector {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 0.5rem;
    min-width: 40px;
    flex-shrink: 0;
}

.sconn-arrow {
    font-size: 1.6rem;
    color: var(--text-dim);
    font-weight: 300;
}
```

---

## Impact Section (Before/After + Contribution)

```css
.section-impact {
    position: relative;
    z-index: 1;
    border-top: 1px solid var(--border);
}

.ba-grid {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    gap: 1.5rem;
    align-items: stretch;
    margin-bottom: 3rem;
}

.ba-card {
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: var(--radius-xl);
    padding: 2rem;
}

.ba-before { border-top: 3px solid var(--red);   }
.ba-after  { border-top: 3px solid var(--green); }

.ba-header { margin-bottom: 1.25rem; }

.ba-badge {
    display: inline-block;
    font-size: 0.7rem;
    font-weight: 800;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    padding: 0.3rem 0.75rem;
    border-radius: var(--radius-full);
}

.ba-badge-before { background: var(--red-muted);   color: var(--red);   }
.ba-badge-after  { background: var(--green-muted); color: var(--green); }

.ba-list {
    list-style: none;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
}

.ba-list li {
    display: flex;
    gap: 0.6rem;
    align-items: flex-start;
    font-size: 0.85rem;
    color: var(--text-muted);
    line-height: 1.5;
}

.ba-before .ba-list li::before { content: '✕'; color: var(--red);   flex-shrink: 0; font-weight: 700; }
.ba-after  .ba-list li::before { content: '✓'; color: var(--green); flex-shrink: 0; font-weight: 700; }

.ba-transform {
    display: flex;
    align-items: center;
    justify-content: center;
}

.ba-transform-arrow {
    font-size: 2rem;
    color: var(--text-dim);
    font-weight: 300;
}

/* Contribution bar */
.contribution {
    display: flex;
    align-items: flex-start;
    gap: 1.25rem;
    padding: 1.5rem 2rem;
    background: linear-gradient(135deg, var(--bg-elevated), var(--bg-surface));
    border: 1px solid var(--border-light);
    border-radius: var(--radius-xl);
}

.contrib-icon { font-size: 1.8rem; flex-shrink: 0; margin-top: 0.1rem; }

.contrib-text {
    font-size: 0.95rem;
    color: var(--text);
    line-height: 1.65;
}
```

---

## Scroll Reveal Animation

```css
.reveal {
    opacity: 0;
    transform: translateY(20px);
    transition: opacity 0.55s ease, transform 0.55s ease;
}

.reveal.visible {
    opacity: 1;
    transform: translateY(0);
}
```

---

## Footer

```css
.footer {
    position: relative;
    z-index: 1;
    text-align: center;
    padding: 1.5rem 2rem;
    border-top: 1px solid var(--border);
    font-size: 0.72rem;
    color: var(--text-dim);
}
```

---

## Utility Classes

```css
.hidden { display: none !important; }
```

---

## Keyframes

```css
@keyframes blink {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0.3; }
}

@keyframes fixPulse {
    0%   { transform: scale(1);    }
    40%  { transform: scale(1.15); }
    100% { transform: scale(1);    }
}

@keyframes valueReveal {
    0%   { opacity: 0; transform: translateY(4px) scale(0.95); }
    60%  { opacity: 1; transform: translateY(-1px) scale(1.05); }
    100% { opacity: 1; transform: translateY(0) scale(1); }
}

@keyframes countFlash {
    0%   { transform: scale(1);    filter: brightness(1); }
    40%  { transform: scale(1.25); filter: brightness(1.5); }
    100% { transform: scale(1);    filter: brightness(1); }
}

@keyframes btnPulse {
    0%, 100% { box-shadow: 0 0 20px rgba(59, 130, 246, 0.35); }
    50%       { box-shadow: 0 0 30px rgba(59, 130, 246, 0.60); }
}

@keyframes fadeInUp {
    from { opacity: 0; transform: translateY(10px); }
    to   { opacity: 1; transform: translateY(0);    }
}
```

---

## Two-Path Root Cause (Pattern C)

> **LAYOUT RULE:** `.path-compare` uses `display: block` — NOT a multi-column grid. Only one `.path-card` is visible at a time via the `hidden` class toggle. Do NOT add `.path-vs` divider elements (unless using Pattern D `.sim-grid` for Canlı Karşılaştırma).

```css
.section-rootcause {
    position: relative;
    z-index: 1;
    border-top: 1px solid var(--border);
}

.path-compare {
    display: block;
    margin-bottom: 2.5rem;
}

.path-card {
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: var(--radius-xl);
    padding: 2rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
    transition: all 0.4s ease;
}

.path-bad  { border-top: 3px solid var(--red);   }
.path-good { border-top: 3px solid var(--green); }

.path-badge {
    display: inline-block;
    font-size: 0.68rem;
    font-weight: 800;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    padding: 0.25rem 0.7rem;
    border-radius: var(--radius-full);
    align-self: flex-start;
}

.path-badge-bad  { background: var(--red-muted);   color: var(--red);   }
.path-badge-good { background: var(--green-muted); color: var(--green); }

.path-title {
    font-size: 1rem;
    font-weight: 700;
    color: var(--text-heading);
}

.path-desc {
    font-size: 0.82rem;
    color: var(--text-muted);
    line-height: 1.6;
}

.path-flow {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    flex-wrap: nowrap;
    margin-top: 0.5rem;
    overflow: hidden;
}

.pf-node {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.3rem;
    background: var(--bg-elevated);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    padding: 0.6rem 0.5rem;
    min-width: 68px;
    text-align: center;
    transition: all 0.4s ease;
    flex-shrink: 0;
}

.pf-node-bad {
    border-color: rgba(248, 113, 113, 0.3);
    background: var(--red-muted);
}

.pf-node-good {
    border-color: rgba(52, 211, 153, 0.3);
    background: var(--green-muted);
}

.pfn-icon  { font-size: 1.3rem; }
.pfn-label { font-size: 0.62rem; font-weight: 700; color: var(--text-muted); line-height: 1.3; text-align: center; }
.pfn-sub   { font-size: 0.55rem; color: var(--text-dim); margin-top: 0.1rem; text-align: center; line-height: 1.3; }
.pfn-sub-bad  { color: var(--red); }
.pfn-sub-good { color: var(--green); }

.pf-arrow {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    flex: 1;
    min-width: 30px;
}

.pfa-line     { width: 100%; height: 2px; background: var(--border-light); }
.pfa-msg      { font-size: 0.56rem; font-weight: 700; font-family: var(--font-mono); white-space: nowrap; padding: 0.15rem 0.4rem; border-radius: var(--radius-sm); }
.pfa-msg-bad  { background: var(--red-muted);   color: var(--red);   }
.pfa-msg-good { background: var(--green-muted); color: var(--green); }
.pfa-tip      { font-size: 0.7rem; color: var(--text-dim); }

.path-result {
    padding: 0.5rem 0.85rem;
    border-radius: var(--radius-md);
    font-size: 0.75rem;
    font-weight: 700;
    font-family: var(--font-mono);
}

.path-result-bad  { background: var(--red-muted);   color: var(--red);   }
.path-result-good { background: var(--green-muted); color: var(--green); }

.rc-callout {
    display: flex;
    align-items: flex-start;
    gap: 1rem;
    padding: 1.25rem 1.5rem;
    background: var(--blue-muted);
    border: 1px solid rgba(96, 165, 250, 0.2);
    border-radius: var(--radius-xl);
}

.rcc-icon { font-size: 1.4rem; flex-shrink: 0; margin-top: 0.1rem; }
.rcc-body { font-size: 0.85rem; color: var(--text-muted); line-height: 1.65; }
```

---

## Live Simulation (Pattern D)

```css
.section-sim {
    position: relative;
    z-index: 1;
    border-top: 1px solid var(--border);
}

.sim-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1.5rem;
    margin-bottom: 2rem;
}

.sim-panel {
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: var(--radius-xl);
    padding: 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
}

.sim-panel-bad  { border-top: 3px solid var(--red);   }
.sim-panel-good { border-top: 3px solid var(--green); }

.sim-panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.sim-badge {
    display: inline-block;
    font-size: 0.68rem;
    font-weight: 800;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    padding: 0.25rem 0.7rem;
    border-radius: var(--radius-full);
}

.sim-badge-bad  { background: var(--red-muted);   color: var(--red);   }
.sim-badge-good { background: var(--green-muted); color: var(--green); }

.sim-controls {
    display: flex;
    justify-content: center;
    gap: 0.75rem;
}

.sim-ctrl-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.35rem;
    padding: 0.65rem 1.5rem;
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    color: var(--text-dim);
    cursor: pointer;
    transition: all 0.3s;
}

.sim-ctrl-both {
    background: linear-gradient(135deg, var(--blue), var(--cyan));
    color: #fff;
    border-color: transparent;
    padding: 0.75rem 2rem;
}
```

---

## Mobile Breakpoint (640-720px)

```css
@media (max-width: 720px) {
    .nav-inner  { padding: 0.75rem 1rem; }
    .sec-inner  { padding: 3.5rem 1.25rem; }

    .hero-layout {
        grid-template-columns: 1fr;
        padding: 3rem 1.25rem;
        gap: 2.5rem;
    }

    .hero-visual { order: -1; }

    .story-track { flex-direction: column; gap: 1rem; }
    .sstep-connector { flex-direction: row; min-width: auto; }

    .ba-grid {
        grid-template-columns: 1fr;
        gap: 1rem;
    }

    .sim-grid {
        grid-template-columns: 1fr;
    }

    .ba-transform { display: none; }
}
```

---

## Hero Layout Grid Sizes by Visual Type

| Visual Type | Right Column | Notes |
|-------------|-------------|-------|
| Phone Mockup | `420px` | Narrower — phone is compact |
| System Panel | `520px` | Wider — panel has stat columns |

---

## Phone Mockup Internals

```css
.ps-statusbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.4rem 1rem 0.25rem;
    font-size: 0.65rem;
    font-weight: 700;
    color: var(--phone-text);
}

.ps-icons { display: flex; gap: 0.35rem; font-size: 0.55rem; }

.ps-navbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.5rem 0.9rem;
    background: var(--phone-nav-bg);
    border-bottom: 1px solid var(--phone-separator);
    font-size: 0.78rem;
    font-weight: 700;
}

.ps-back, .ps-nav-action { color: var(--phone-text-muted); font-size: 0.9rem; }

.ps-item-header {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.75rem 0.9rem 0.5rem;
    font-size: 0.7rem;
}

.ps-active-badge {
    background: var(--phone-badge-bg);
    color: var(--phone-badge-color);
    font-weight: 800;
    font-size: 0.58rem;
    padding: 0.15rem 0.45rem;
    border-radius: var(--radius-full);
}

.ps-item-id { font-weight: 700; color: var(--phone-text); }
.ps-item-type { color: var(--phone-text-muted); font-size: 0.65rem; }

.ps-sep { height: 1px; background: var(--phone-separator); margin: 0 0.9rem; }

.ps-fields { padding: 0.6rem 0.9rem; display: flex; flex-direction: column; gap: 0.5rem; }

.psf-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 0.7rem;
    padding: 0.25rem 0;
}

.psf-label { color: var(--phone-text-muted); }
.psf-value { font-weight: 600; color: var(--phone-text); }

.psf-row-highlight {
    flex-direction: column;
    align-items: stretch;
    gap: 0.35rem;
    padding: 0.55rem 0.65rem;
    border-radius: var(--radius-md);
    border: 1px solid var(--phone-separator);
    background: var(--phone-bg);
    transition: all 0.35s ease;
}

.psf-row-highlight.state-bad { border-color: rgba(248, 113, 113, 0.45); background: rgba(248, 113, 113, 0.08); }
.psf-row-highlight.state-good { border-color: rgba(52, 211, 153, 0.45); background: rgba(52, 211, 153, 0.08); }

.psf-part-inner { display: flex; justify-content: space-between; align-items: center; }
.psf-part-tooltip { font-size: 0.6rem; color: var(--phone-text-muted); line-height: 1.35; }
.value-bad { color: #dc2626; font-weight: 800; }
.value-good { color: #059669; font-weight: 800; }

.ps-action { padding: 0.6rem 0.9rem 0.9rem; }
.ps-action-btn {
    text-align: center;
    padding: 0.55rem;
    border-radius: var(--radius-md);
    background: #1d4ed8;
    color: #fff;
    font-size: 0.72rem;
    font-weight: 700;
}
```

---

## System Panel Internals

```css
.sys-stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
    gap: 0.75rem;
}

.stat-col {
    background: var(--bg-elevated);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    padding: 0.75rem;
    text-align: center;
}

.stat-label { font-size: 0.65rem; color: var(--text-muted); margin-bottom: 0.25rem; }
.stat-value { font-size: 1.5rem; font-weight: 800; color: var(--text-heading); }
.stat-blue { color: var(--blue); }
.stat-note { font-size: 0.62rem; margin-top: 0.25rem; min-height: 0.9rem; }
.stat-note-bad { color: var(--red); }
.stat-note-good { color: var(--green); }

.sys-sep { height: 1px; background: var(--border); margin: 1rem 0; }
.sys-btn-wrap { display: flex; flex-direction: column; align-items: center; gap: 0.45rem; }
.sys-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.6rem 1.25rem;
    border-radius: var(--radius-md);
    font-size: 0.8rem;
    font-weight: 700;
    transition: all 0.3s ease;
}
.sys-btn-label { font-size: 0.72rem; color: var(--text-muted); }
```

---

## Mismatch Root Cause (Pattern A)

```css
.section-mismatch { position: relative; z-index: 1; border-top: 1px solid var(--border); }

.mismatch-arena {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    gap: 1.25rem;
    align-items: center;
    margin-bottom: 2rem;
}

.ma-card {
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: var(--radius-xl);
    padding: 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
}

.mac-eyebrow { display: flex; align-items: center; gap: 0.5rem; font-size: 0.72rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: 1px; }
.mac-dot { width: 8px; height: 8px; border-radius: 50%; }
.mac-dot-green { background: var(--green); }
.mac-dot-red { background: var(--red); }
.mac-field-label { font-size: 0.7rem; color: var(--text-dim); }
.mac-field-name { font-family: var(--font-mono); font-size: 0.9rem; padding: 0.5rem 0.75rem; background: var(--bg-elevated); border-radius: var(--radius-md); border: 1px solid var(--border); }
.fn-common { color: var(--text-muted); }
.fn-diff { font-weight: 800; padding: 0.1rem 0.25rem; border-radius: var(--radius-sm); }
.fn-match, .fn-fixed { background: var(--green-muted); color: var(--green); }
.fn-mismatch { background: var(--red-muted); color: var(--red); }
.mac-value, .mac-status { font-size: 0.8rem; color: var(--text-muted); }
.mac-value-num { color: var(--text-heading); }

.ma-indicator { display: flex; flex-direction: column; align-items: center; gap: 0.35rem; text-align: center; }
.mai-symbol { font-size: 1.8rem; font-weight: 900; color: var(--red); }
.mai-symbol.matched { color: var(--green); }
.mai-label { font-size: 0.7rem; font-weight: 700; color: var(--red); }
.mai-label.matched { color: var(--green); }
.mai-arrow { color: var(--text-dim); }
.mir-bad, .mcs-bad { color: var(--red); font-weight: 700; }
.mir-good, .mcs-good { color: var(--green); font-weight: 700; }

.mismatch-callout {
    display: flex;
    align-items: flex-start;
    gap: 1rem;
    padding: 1.25rem 1.5rem;
    background: var(--blue-muted);
    border: 1px solid rgba(96, 165, 250, 0.2);
    border-radius: var(--radius-xl);
}
.mc-icon { font-size: 1.3rem; flex-shrink: 0; }
.mc-body { font-size: 0.85rem; color: var(--text-muted); line-height: 1.6; }

@media (max-width: 720px) {
    .mismatch-arena { grid-template-columns: 1fr; }
}
```

---

## Two-Bug Root Cause (Pattern B) & Config Card (Pattern C)

```css
.section-bugs { position: relative; z-index: 1; border-top: 1px solid var(--border); }
.bugs-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.5rem; margin-bottom: 2rem; }
.bug-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-xl); padding: 1.5rem; display: flex; flex-direction: column; gap: 0.85rem; }
.bug-num-badge { display: inline-block; align-self: flex-start; font-size: 0.68rem; font-weight: 800; padding: 0.2rem 0.65rem; border-radius: var(--radius-full); background: var(--red-muted); color: var(--red); text-transform: uppercase; }
.bug-title { font-size: 1rem; font-weight: 700; color: var(--text-heading); }
.bug-desc { font-size: 0.82rem; color: var(--text-muted); line-height: 1.6; }
.bug-math { background: var(--bg-elevated); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.85rem 1rem; display: flex; flex-direction: column; gap: 0.45rem; }
.bm-row { display: flex; justify-content: space-between; font-size: 0.78rem; }
.bm-label { color: var(--text-muted); }
.bm-val { font-weight: 700; font-family: var(--font-mono); }
.bm-blue { color: var(--blue); }
.bm-amber { color: var(--amber); }
.bm-fixed { color: var(--green); font-weight: 800; }
.bm-sep { height: 1px; background: var(--border); margin: 0.2rem 0; }
.bug-fix-strip { padding: 0.75rem 1rem; border-radius: var(--radius-md); background: var(--bg-elevated); border: 1px solid var(--border); transition: all 0.3s ease; }
.bug-fix-strip.strip-active { background: var(--green-muted); border-color: rgba(52, 211, 153, 0.3); }
.bfs-label { font-size: 0.68rem; font-weight: 800; color: var(--text-dim); text-transform: uppercase; margin-bottom: 0.25rem; }
.bfs-body { font-size: 0.8rem; color: var(--text-muted); }

.combined-equation { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-xl); padding: 1.25rem 1.5rem; text-align: center; }
.combined-equation.ceq-good { border-color: rgba(52, 211, 153, 0.35); background: var(--green-muted); }
.ceq-title { font-size: 1rem; font-weight: 800; color: var(--text-heading); margin-bottom: 0.35rem; }
.ceq-sub { font-size: 0.82rem; color: var(--text-muted); }

.pfn-cache, .pfn-result { font-size: 0.6rem; padding: 0.15rem 0.45rem; border-radius: var(--radius-sm); }
.pfn-result-bad { background: var(--red-muted); color: var(--red); }
.pfn-result-good { background: var(--green-muted); color: var(--green); }

.config-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-xl); padding: 1.5rem; }
.config-eyebrow { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; color: var(--text-dim); margin-bottom: 1rem; }
.config-rows { display: flex; flex-direction: column; gap: 0.65rem; }
.cfg-row { padding: 0.85rem 1rem; border-radius: var(--radius-md); border: 1px solid var(--border); background: var(--bg-elevated); transition: all 0.3s ease; }
.cfg-row.rc-active { border-color: var(--blue); }
.cfg-label { font-size: 0.68rem; color: var(--text-dim); margin-bottom: 0.2rem; }
.cfg-value { font-family: var(--font-mono); font-size: 0.82rem; font-weight: 700; }
.cfg-value-bad { color: var(--red); }
.cfg-value-good { color: var(--green); }
.cfg-desc { font-size: 0.76rem; color: var(--text-muted); margin-top: 0.25rem; }
.cfg-arrow { text-align: center; color: var(--text-dim); }
```

