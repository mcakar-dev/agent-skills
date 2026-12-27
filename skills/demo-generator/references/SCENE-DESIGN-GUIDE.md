# Scene Design Guide

Use this guide in **Phase 1 (Storyboard & Data Contract)** and **Phase 3 (Player Copy)** to design a domain-original, stakeholder-friendly story inside the standardized 16:9 cinema format.

## 1. Consistent Frame vs. Original Content

Stakeholders should recognize the presentation format immediately while feeling that every metaphor, visual, and example belongs uniquely to the issue being presented:

| Keep Consistent (Brand Frame) | Tailor Per Issue (Open Creative Slot) |
|-------------------------------|---------------------------------------|
| 16:9 `1280×720` scaled cinema stage | Visual metaphor & 3D diorama environments |
| 5 scenes / 58 seconds default structure | Scene titles, story beats, and Scene 2–3 **upper interactive band** design (`top: 68px; max-height: 148px;`) |
| Pixar / claymation 3D diorama aesthetic | Domain-native interaction & interactive proof (phone, email, search card, receipt, approval board, rail, etc.) |
| Navy-glass surface, semantic palette, signboard + bottom pills + single-line subtitles | Realistic sample values, categories, and scenarios |
| Standard bottom control bar (`Play/Pause`, scrubber, chapters, speed, `CC`, fullscreen) | Conditional Mute button (when optional audio exists) and inline `TR / EN` button (only when `TR+ENG` is requested) |

> **Anti-Monotony & Anti-Rail-Default Rule:** The Scene 2–3 upper interactive band is an **open creative zone**, NOT a mandatory conveyor belt. Use tracks/rails **only** when items genuinely flow, queue, split, or filter over time. Otherwise design the domain's natural visual mechanism inside the shared navy-glass harmony contract (see `PLAYER-ARCHITECTURE.md`), and present a **1-sentence design rationale** in Phase 1.

## 2. Domain-to-Metaphor Inspiration *(Open, Not a Closed Menu)*

Use the examples below as starting sparks — invent a different metaphor whenever the issue calls for something more natural:

| Issue Type | Suggested 3D Metaphor | Conceptual Interactive Overlay |
|------------|----------------------|--------------------------------|
| Queue / latency / traffic contention | Single crowded tunnel vs. dual express & standard lanes | Live timer countdown, dynamic queue position badge, side-by-side arrival |
| Reporting / audit / counting bug | Overflowing mixed bin vs. scanner gate + categorized trays | Misclassification into single bin vs. filtered category counters |
| Data enrichment / tagging & search | Filing cabinet or index archive with labeled drawers | Card missing a key tab (`0` search results) vs. new tab added (instant match) |
| Mobile / customer-facing UX bug | Cozy desk or living room holding a device + status lamp | Authentic phone mockup transitioning from blocked/empty to populated/success |
| Checkout / pricing / discount calculation | Storefront counter with receipt printer & coin scale | Live invoice line-item breakdown showing wrong vs. corrected totals |
| Workflow / approval / state mismatch | Desk with stamp pad, routed envelopes, and status board | Step-by-step approval tracker resolving stuck vs. completed handoffs |
| Access / permission / visibility defect | Keycard gate or tabbed filing cabinet with colored locks | Toggleable role view showing restricted vs. authorized visibility |

## 3. Non-Technical Language Rules

Every visible word on screen — signboards, cards, chips, pills, badges, subtitles, and chapter labels — must be understandable by a non-technical stakeholder.

| Avoid (Technical Jargon) | Rewrite (Plain Business Language) |
|--------------------------|-----------------------------------|
| `API`, `endpoint`, `HTTP 500`, `payload`, `DTO` | Service, request, screen, response, message details |
| `DB`, `SQL`, `table`, `column`, `NULL`, `index` | Record, storage, missing value, lookup speed |
| `Kafka`, `consumer`, `thread pool`, `async`, `queue worker` | Background flow, processing line, shared lane |
| `flag`, `config`, `env`, `pod`, `deploy`, `cache` | Rule, setting, live system, saved copy |
| `SecurityContext`, `exception`, `NPE`, `UUID`, `retry job` | Session badge, unexpected error, automatic retry |
| Internal IDs, header codes, secret keys, real PII | Plain category labels and masked placeholders (e.g., `+90 5** *** **63`) |

## 4. Single Source of Truth Data Contract

Before generating visuals or code, lock **one** verified Data Contract table during Phase 1 and derive **every** scene's numbers, badges, chip labels, and animations from that exact table:

- **Total Parity:** Category breakdowns MUST sum exactly to the reported total (e.g., `Company A: 23` + `Company B: 12` + `Company C: 0` = **`35`**, and the comparison bar shows `35 = 35`).
- **No Contradictory Error Tokens:** If a category has `0` errors in the Data Contract, NEVER spawn error chips/packets for that category in Scene 2 or Scene 3.
- **Honest Ordering:** Sort multi-category breakdowns strictly descending (`23 → 12 → 0`) whenever the requirement or report specifies ranking.
- **No Invented Labels:** Do NOT add unrequested qualifiers such as "Priority", "Critical", or "Review" to categories unless the source document or user explicitly requires them; give equal error categories identical error styling.
- **Representative Masked Values:** Use clean, memorable values aligned with the source document or confirmed with the user. Never invent conflicting numbers across scenes.

## 5. Multi-Problem Scoping Rule

When a source document solves more than one issue (e.g., a stakeholder-visible reporting fix plus a background infrastructure safeguard):
- **Ask in Phase 1** which problem(s) should be featured instead of cramming everything into 58 seconds.
- Default to keeping a single clear narrative arc so non-technical stakeholders follow effortlessly.

## 6. Single-Line Subtitle Budget & 1-to-1 Voiceover Parity

Subtitles sit inside a single crisp line at the bottom of the `1280×720` stage (`font-size: 17.5px`, `max-width: 1180px`, `white-space: nowrap`):

- Provide **2 subtitle beats per scene** (splitting each scene roughly in half).
- Keep every subtitle **≤ 98 characters** (ideally 70–95 characters) so it never wraps or overflows at `1280px` width. When `TR+ENG` is selected, **both** the `TR` and `ENG` beats must independently satisfy `≤ 98 characters`.
- **Single Source of Truth with `voiceover-script.md`:** Each scene's narration paragraph MUST equal `Beat 1 + " " + Beat 2` **character-for-character** — never write separate paraphrased copy for captions vs. speech.
- **Shared spoken/on-screen phrasing:** Avoid cryptic shorthand symbols (`≠`, `→`, `~`, `>`) inside subtitle/narration sentences so identical text reads cleanly both on screen and aloud. Keep standard digits and times (`08:00`, `7`, `113`, `100%`), which modern TTS engines read naturally.
- Write natural spoken-style sentences without jargon or bullet fragments.

## 7. Controlled Exception Policy (Scenes & Duration)

The standard format is **5 scenes / 58 seconds** (`1. Problem`, `2. Before`, `3. Solution`, `4. Comparison`, `5. Impact`).

An exception (e.g., **6 scenes** or **65–75 seconds**) is allowed **only** when compressing to 5 scenes / 58s would genuinely harm clarity or hide a mandatory workflow step:
1. Flag the need explicitly at the end of **Phase 1**.
2. State the proposed scene count, total duration, and exact 1-sentence reason.
3. Wait for **explicit user approval** before generating images or code.
4. Never silently exceed 5 scenes or 58 seconds.
