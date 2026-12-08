# [ISSUE_KEY]: Agile Story Breakdown

## Decision: Single Story or Split?

> [!CAUTION]
> **Verdict.** [Must be split / Can remain single] — [One-line rationale]

### Evaluation Criteria

| Criterion | Assessment |
|:----------|:-----------|
| **Atomic deploy** | [Yes/No — Must all parts deploy together as one indivisible change?] |
| **Uniform risk profile** | [Yes/No — Do all parts carry the same risk?] |
| **Single-scope testability** | [Yes/No — Can one focused test scope verify everything?] |
| **Sprint capacity** | [Yes/No — Does full end-to-end scope fit in one sprint?] |
| **INVEST compliance** | [Yes/No — Does a single story satisfy all 6 INVEST dimensions?] |

---

## Option A: Single Story Template (Use when Verdict = Can remain single)

### [ISSUE_KEY]: [Title]

**Type:** Story | **SP:** N | **Risk:** [Low/Medium/High] | **Priority:** P0

**Description:**

[One paragraph: what this story delivers end-to-end]

**Analysis:**

* [Analysis task 1]
* [Analysis task 2]

**Development:**

* [Development task 1]
* [Development task 2]

**Acceptance Criteria:**

* [ ] [Criterion 1 — Given/When/Then]
* [ ] [Criterion 2 — Given/When/Then]

**DoD:** [One-line: what "done" means for this story]

---

## Option B: Split Breakdown Template (Use when Verdict = Must be split)

## Story Map (Dependency Graph)

```mermaid
graph TD
    S1["Subtask 1: Title"]
    S2["Subtask 2: Title"]
    S3["Subtask 3: Title"]

    S1 --> S2
    S1 --> S3

    style S1 fill:#2d6a4f,stroke:#1b4332,color:#fff
    style S2 fill:#e9c46a,stroke:#b08926,color:#1b1b1b
    style S3 fill:#e76f51,stroke:#c1121f,color:#fff
```

> [!IMPORTANT]
> [Critical ordering constraints, if any]

---

## Sprint Planning

* **Assumed Sprint Capacity:** [N SP / sprint — confirm with team]

### Sprint N: [Theme]

| Subtask | Title | SP | Risk | Scope Summary |
|:--------|:------|:---|:-----|:--------------|
| **[ISSUE_KEY]-1** | [Title] | **N** | [Low/Medium/High] | Analysis + Dev + Testing |
| **[ISSUE_KEY]-2** | [Title] | **N** | [Low/Medium/High] | Analysis + Dev + Testing |

### Sprint N+1: [Theme]

| Subtask | Title | SP | Risk | Scope Summary |
|:--------|:------|:---|:-----|:--------------|
| **[ISSUE_KEY]-3** | [Title] | **N** | [Low/Medium/High] | Analysis + Dev + Testing |

---

## Story Details

---

### [ISSUE_KEY]-1: [Title]

**Type:** Story | **SP:** N | **Risk:** [Low/Medium/High] | **Priority:** P0

**Dependency:** None (Foundation)

**Description:**

[One paragraph: what this story delivers end-to-end]

**Analysis:**

* [Analysis task 1]
* [Analysis task 2]

**Development:**

* [Development task 1]
* [Development task 2]

**Acceptance Criteria:**

* [ ] [Criterion 1]
* [ ] [Criterion 2]
* [ ] [Criterion 3]

**DoD:** [One-line: what "done" means for this story]

---

### [ISSUE_KEY]-2: [Title]

**Type:** Story | **SP:** N | **Risk:** [Low/Medium/High] | **Priority:** P0

**Dependency:** [ISSUE_KEY]-1 ✅

**Description:**

[One paragraph: what this story delivers end-to-end]

**Analysis:**

* [Analysis task 1]

**Development:**

* [Development task 1]
* [Development task 2]

**Acceptance Criteria:**

* [ ] [Criterion 1]
* [ ] [Criterion 2]

**DoD:** [One-line: what "done" means for this story]

---

## MVP Scope

> [!TIP]
> **MVP = [ISSUE_KEY]-1 + [ISSUE_KEY]-2** → [One-line MVP outcome]

| Tier | Stories | Outcome |
|:-----|:--------|:--------|
| **MVP (Must Have)** | [ISSUE_KEY]-1, [ISSUE_KEY]-2 | [What the MVP delivers] |
| **Post-MVP (Should Have)** | [ISSUE_KEY]-3 | [What post-MVP adds] |
| **Tech Debt (Nice to Have)** | [ISSUE_KEY]-N | [Cleanup scope] |

```mermaid
graph LR
    subgraph MVP ["🎯 MVP - Sprint N"]
        S1["[ISSUE_KEY]-1"]
        S2["[ISSUE_KEY]-2"]
    end

    subgraph POST ["📦 Post-MVP - Sprint N+1"]
        S3["[ISSUE_KEY]-3"]
    end

    S1 --> S2
    S1 --> S3

    style MVP fill:#e8f5e9,stroke:#2d6a4f,color:#1b1b1b
    style POST fill:#e3f2fd,stroke:#0077b6,color:#1b1b1b
```

---

## Effort Summary

| Metric | Value |
|:-------|:------|
| **Total Story Points** | **N SP** |
| **MVP Story Points** | **N SP** |
| **Estimated Sprints** | N (based on stated sprint capacity) |
| **Highest Risk Story** | [ISSUE_KEY]-N ([reason]) |
| **Deploy Order** | S1 → S2 → S3 → ... |
