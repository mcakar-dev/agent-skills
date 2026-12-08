# JavaScript Reference

Complete JavaScript pattern for demo interactivity. All demos share the same defensive, error-isolated structure.

---

## Core Structure

```javascript
(function () {
    'use strict';

    /* ══════════════════════════════════════
       Safe Storage Helpers
    ══════════════════════════════════════ */
    function getSavedTheme() {
        try {
            return localStorage.getItem('theme') || 'dark';
        } catch (err) {
            return 'dark';
        }
    }

    function saveTheme(theme) {
        try {
            localStorage.setItem('theme', theme);
        } catch (err) {
            /* Ignore storage errors under restricted file:// or sandboxed frames */
        }
    }

    /* ══════════════════════════════════════
       State
    ══════════════════════════════════════ */
    let currentState = 'before';
    let currentTheme = getSavedTheme();

    /* ══════════════════════════════════════
       Theme
    ══════════════════════════════════════ */
    function updateThemeIcon() {
        const icon = document.getElementById('themeIcon');
        if (icon) icon.textContent = currentTheme === 'dark' ? '☀️' : '🌙';
    }

    function toggleTheme() {
        currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.body.className = 'theme-' + currentTheme;
        saveTheme(currentTheme);
        updateThemeIcon();
    }

    /* ══════════════════════════════════════
       Global State Toggle
    ══════════════════════════════════════ */
    function setState(state) {
        if (currentState === state) return;
        currentState = state;
        applyAllSections(state);
    }

    function applyAllSections(state) {
        const isBefore = state === 'before';

        const btnBefore = document.getElementById('navBtnBefore');
        const btnAfter  = document.getElementById('navBtnAfter');
        if (btnBefore) btnBefore.classList.toggle('active', isBefore);
        if (btnAfter) btnAfter.classList.toggle('active', !isBefore);

        const updaters = [
            () => updateHeroText(isBefore),
            () => updateHeroVisual(isBefore),      // issue-specific
            () => updateHeroCallout(isBefore),
            () => updateStoryTitle(isBefore),
            () => updateStoryEndCard(isBefore),
            () => updateRootCauseTitle(isBefore),
            () => updateRootCause(isBefore),        // issue-specific
            () => updateRootCauseCallout(isBefore)  // if applicable
        ];

        updaters.forEach((fn) => {
            try {
                fn();
            } catch (err) {
                console.error('Section update failed:', err);
            }
        });
    }

    /* ══════════════════════════════════════
       Boot
    ══════════════════════════════════════ */
    document.body.className = 'theme-' + currentTheme;
    updateThemeIcon();
    initReveal();
    applyAllSections('before');

    window.setState = setState;
    window.toggleTheme = toggleTheme;
})();
```

---

## Shared Update Functions

### Hero Text Accent & Callout

```javascript
function updateHeroText(isBefore) {
    const accent = document.getElementById('titleAccent');
    if (!accent) return;
    if (isBefore) {
        accent.textContent = '{{Hero Accent Before}}';
        accent.classList.remove('fixed');
    } else {
        accent.textContent = '{{Hero Accent After}}';
        accent.classList.add('fixed');
    }
}

function updateHeroCallout(isBefore) {
    const callout = document.getElementById('heroCallout');
    const text    = document.getElementById('heroCalloutText');
    if (!callout || !text) return;

    if (isBefore) {
        callout.classList.remove('callout-good');
        text.textContent = '{{Before callout text}}';
    } else {
        callout.classList.add('callout-good');
        text.textContent = '{{After callout text}}';
    }
}
```

### Story Title & End Card (Step 3)

> **IMPORTANT:** `id="storyEndIcon"` sits directly on `.sstep-icon-wrap`. Never use `.parentElement`.

```javascript
function updateStoryTitle(isBefore) {
    const title = document.getElementById('storyTitle');
    if (!title) return;
    title.textContent = isBefore ? '{{Story Title (before)}}' : '{{Story Title (after)}}';
}

function updateStoryEndCard(isBefore) {
    const iconWrap = document.getElementById('storyEndIcon');
    const title    = document.getElementById('storyEndTitle');
    const body     = document.getElementById('storyEndBody');
    if (!iconWrap || !title || !body) return;

    iconWrap.classList.remove('sstep-bad', 'sstep-good');

    if (isBefore) {
        iconWrap.textContent = '{{Bad Emoji}}';
        iconWrap.classList.add('sstep-bad');
        title.textContent    = '{{Step 3 Title (before)}}';
        body.textContent     = '{{Step 3 Body (before)}}';
    } else {
        iconWrap.textContent = '{{Good Emoji}}';
        iconWrap.classList.add('sstep-good');
        title.textContent    = '{{Step 3 Title (after)}}';
        body.textContent     = '{{Step 3 Body (after)}}';
    }
}
```

---

## Issue-Specific Update Functions

### Pattern A: Mismatch Root Cause

```javascript
function updateMismatchSection(isBefore) {
    const maiSymbol      = document.getElementById('maiSymbol');
    const maiLabel       = document.getElementById('maiLabel');
    const mirBad         = document.getElementById('mirBad');
    const mirGood        = document.getElementById('mirGood');
    const fnReceiverDiff = document.getElementById('fnReceiverDiff');
    const mcsBad         = document.getElementById('mcsBad');
    const mcsGood        = document.getElementById('mcsGood');
    if (!maiSymbol || !maiLabel || !mirBad || !mirGood || !fnReceiverDiff || !mcsBad || !mcsGood) return;

    if (isBefore) {
        maiSymbol.textContent = '≠';
        maiSymbol.classList.remove('matched');
        maiLabel.textContent  = '{{Mismatch Label Before}}';
        maiLabel.classList.remove('matched');
        mirBad.classList.remove('hidden');
        mirGood.classList.add('hidden');
        fnReceiverDiff.textContent = '{{wrong suffix}}';
        fnReceiverDiff.classList.remove('fn-fixed', 'fn-match');
        fnReceiverDiff.classList.add('fn-mismatch');
        mcsBad.classList.remove('hidden');
        mcsGood.classList.add('hidden');
    } else {
        maiSymbol.textContent = '=';
        maiSymbol.classList.add('matched');
        maiLabel.textContent  = '{{Match Label After}}';
        maiLabel.classList.add('matched');
        mirBad.classList.add('hidden');
        mirGood.classList.remove('hidden');
        fnReceiverDiff.classList.add('fn-fixed', 'fn-match');
        fnReceiverDiff.classList.remove('fn-mismatch');
        setTimeout(() => {
            fnReceiverDiff.textContent = '{{correct suffix}}';
        }, 80);
        mcsBad.classList.add('hidden');
        mcsGood.classList.remove('hidden');
    }
}
```

### Pattern B: Two-Bug Root Cause

```javascript
function updateBugCards(isBefore) {
    const bm1Result = document.getElementById('bm1Pending');
    const bugFix1   = document.getElementById('bugFix1');
    if (!bm1Result || !bugFix1) return;

    if (isBefore) {
        bm1Result.textContent = '{{broken calculation}} ⚠';
        bugFix1.classList.remove('strip-active');
    } else {
        bm1Result.innerHTML = '{{fixed calculation}} <strong class="bm-fixed">0 ✓</strong>';
        bugFix1.classList.add('strip-active');
    }
}

function updateCombinedEquation(isBefore) {
    const eq  = document.querySelector('.combined-equation');
    const t   = document.getElementById('ceqTitle');
    const sub = document.getElementById('ceqSub');
    if (!eq || !t || !sub) return;

    if (isBefore) {
        eq.classList.remove('ceq-good');
        t.textContent   = '{{broken total}}';
        sub.textContent = '{{broken explanation}}';
    } else {
        eq.classList.add('ceq-good');
        t.textContent   = '{{fixed total}}';
        sub.textContent = '{{fixed explanation}}';
    }
}
```

### Root Cause Title, Callout & Pattern C (Two-Path)

```javascript
function updateRootCauseTitle(isBefore) {
    const title = document.getElementById('rcTitle');
    const sub   = document.getElementById('rcSub');
    if (!title || !sub) return;
    title.textContent = isBefore ? '{{Root Cause Title (before)}}' : '{{Root Cause Title (after)}}';
    sub.textContent   = isBefore ? '{{Root Cause Sub (before)}}'   : '{{Root Cause Sub (after)}}';
}

function updateRootCauseCallout(isBefore) {
    const body = document.getElementById('rcCalloutBody');
    if (!body) return;
    body.textContent = isBefore ? '{{Root Cause Callout (before)}}' : '{{Root Cause Callout (after)}}';
}

function updateRootCause(isBefore) {
    const pathBad  = document.getElementById('pathBad');
    const pathGood = document.getElementById('pathGood');
    if (!pathBad || !pathGood) return;

    pathBad.classList.toggle('hidden', !isBefore);
    pathGood.classList.toggle('hidden', isBefore);

    const cfgOld = document.getElementById('cfgOld');
    const cfgNew = document.getElementById('cfgNew');
    if (cfgOld) cfgOld.classList.toggle('rc-active', isBefore);
    if (cfgNew) cfgNew.classList.toggle('rc-active', !isBefore);
}
```

### Pattern D: Simulation (`startSimulation`)

```javascript
let simTimeoutsBefore = [];
let simTimeoutsAfter = [];

function clearSimTimeouts(mode) {
    if (mode === 'both' || mode === 'before') {
        simTimeoutsBefore.forEach((t) => clearTimeout(t));
        simTimeoutsBefore = [];
    }
    if (mode === 'both' || mode === 'after') {
        simTimeoutsAfter.forEach((t) => clearTimeout(t));
        simTimeoutsAfter = [];
    }
}

function startSimulation(mode) {
    clearSimTimeouts(mode);

    if (mode === 'both' || mode === 'before') {
        const pbBefore = document.getElementById('simProgressBarBefore');
        if (pbBefore) pbBefore.style.width = '0%';
        simTimeoutsBefore.push(setTimeout(() => {
            if (pbBefore) pbBefore.style.width = '100%';
        }, 100));
    }

    if (mode === 'both' || mode === 'after') {
        const pbAfter = document.getElementById('simProgressBarAfter');
        if (pbAfter) pbAfter.style.width = '0%';
        simTimeoutsAfter.push(setTimeout(() => {
            if (pbAfter) pbAfter.style.width = '100%';
        }, 100));
    }
}
```

---

## Scroll-Driven Reveal (`IntersectionObserver`)

```javascript
function initReveal() {
    const elements = document.querySelectorAll('.reveal');

    if (!('IntersectionObserver' in window)) {
        elements.forEach((el) => el.classList.add('visible'));
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el    = entry.target;
            const delay = parseInt(el.getAttribute('data-delay') || '0', 10);
            setTimeout(() => el.classList.add('visible'), delay);
            observer.unobserve(el);
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });

    elements.forEach((el) => observer.observe(el));
}
```

---

## Class Interaction Rules

> [!CAUTION]
> **`hidden` and `reveal` must NEVER coexist on the same element.** Elements toggled via `hidden` (`display: none !important`) never intersect the viewport while hidden, leaving `reveal` stuck at `opacity: 0`.
