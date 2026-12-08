# Skill Template

Copy this skeleton into a new `<skill-name>/SKILL.md` and replace all `{{placeholders}}`.

````markdown
---
name: {{skill-name}}
description: {{Action verb and summary of what this skill does}}. Use when {{specific activation triggers}}.
compatibility: {{Optional environment prerequisites}}
---

# {{Skill Title}}

## When to use this skill

Activate when the user wants to:
- {{Trigger 1}}
- {{Trigger 2}}
- {{Trigger 3}}

## Workflow

Copy this checklist and track progress:
```
Task Progress:
- [ ] Step 1: {{First step}}
- [ ] Step 2: {{Second step}}
- [ ] Step 3: {{Verification step}}
```

---

## Step 1: {{First step title}}

{{Instructions for step 1}}

---

## Step 2: {{Second step title}}

{{Instructions for step 2}}

---

## Step 3: {{Verification}}

Verify the output:
```bash
{{verification command}}
```

---

## Quick reference

| Command | Description |
|---------|-------------|
| `{{cmd1}}` | {{description}} |

---

## Examples

**Example 1: {{Scenario}}**

Input:
```
{{input}}
```

Output:
```
{{expected output}}
```

---

## References

- `[REFERENCE.md](references/REFERENCE.md)` — Technical details (link when present)
- `[EXAMPLES.md](references/EXAMPLES.md)` — Additional examples (link when present)
````
