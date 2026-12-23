---
name: bash-script-generator
description: Generates production-ready Bash scripts following TDD, Clean Code, SOLID, DRY, KISS, and YAGNI principles. Use when the user requests bash/shell script creation, automation scripts, or mentions shell scripting workflow.
compatibility: Requires Bash 3.2+; shellcheck and bats recommended
---

# Bash Script Generation

## When to use this skill

Activate when the user wants to:
- Create a new Bash script following best practices
- Automate a task with a production-ready shell script
- Scaffold a script with proper structure, error handling, and tests
- Update or refactor an existing script to comply with Clean Code, SOLID, DRY, KISS, YAGNI

## Workflow

Copy this checklist and track progress:
```
Script Generation Progress:
- [ ] Phase 0: Input & Context
- [ ] Phase 1: Blueprint & Plan
- [ ] Phase 2: TDD Cycle (Red → Green → Refactor)
- [ ] Phase 3: Integration & Wiring
- [ ] Phase 4: Verification Loop
- [ ] Phase 5: Self-Review
- [ ] Phase 6: Handoff
```

---

## Phase 0: Input & Context

> **`<workspace_root>`**: Active IDE workspace root folder if available; otherwise the active git repository root (`git rev-parse --show-toplevel`).

### Gather requirements

1. **Ask what the script should do:**
   > "What task should this script automate? Describe the inputs, expected outputs, and any external dependencies."

2. **Determine scope:**
   - Single-purpose utility or multi-step workflow?
   - Interactive or CI/CD execution?
   - Target shell: `bash` (default), `sh` (POSIX), or `zsh`?

3. **Check existing conventions:**
   Read existing project instruction/profile files first (`AGENTS.md`, `.github/copilot-instructions.md`, or user-referenced `*.instructions.md`). Only if shell conventions are undocumented, inspect 1–2 representative scripts:
   ```bash
   find <workspace_root> \( -name "*.sh" -o -name "*.bash" \) -not -path "*/.git/*" -not -path "*/node_modules/*" 2>/dev/null | head -2
   ```

4. **Decision tree:**
   - **IF existing scripts found:** Analyze conventions (naming, structure, error handling patterns).
   - **IF no scripts:** Use the canonical structure from [assets/script-template.sh](assets/script-template.sh).

> [!CAUTION]
> **IF requirements are UNCLEAR → STOP. Ask clarifying questions. Do NOT assume or guess.**

---

## Phase 1: Blueprint & Plan

### Script architecture

Decompose into single-responsibility functions (follow [references/SHARED_BASH_STANDARDS.md](references/SHARED_BASH_STANDARDS.md)):

| Component | Purpose | Rule |
|-----------|---------|------|
| `main()` | Orchestrator — delegates to helper functions | ≤ 20 lines |
| `usage()` | Print help/usage text | Pure output, no logic |
| `parse_args()` | Argument parsing via `getopts` or `while`/`case` | Only parsing, no side effects |
| `validate_input()` | Input validation and precondition checks | Fail-fast with clear messages |
| `<action>()` | Core business logic (one function per action) | ≤ 50 lines, single responsibility |
| `cleanup()` | Resource cleanup, temp file removal | Registered via `trap` only if needed |
| `log_*()` | Logging utilities (info, warn, error) | Output to `stderr` |

### Propose structure

Before proceeding, output:
```
I plan to create:
1. `<script-name>.sh` — Main script
   Functions: main, usage, parse_args, validate_input, <action>...
   Constants: <list readonly constants>
   Dependencies: <external tools required>

2. `test_<script-name>.bats` (or `test_<script-name>.sh`) — Test suite

Proceed?
```

**Wait for user confirmation before Phase 2.**

---

## Phase 2: TDD Cycle

> [!IMPORTANT]
> **Do NOT generate implementation until tests are defined.**

### Step A: Skeleton Creation

```bash
#!/usr/bin/env bash
set -euo pipefail

SCRIPT_NAME="$(basename "${BASH_SOURCE[0]}")"
readonly SCRIPT_NAME

usage() {
    cat <<EOF
Usage: ${SCRIPT_NAME} [OPTIONS] <arguments>

Description:
    <Brief description>

Options:
    -h, --help    Show this help message
EOF
}

main() {
    echo "Not implemented" >&2
    exit 1
}

main "$@"
```

### Step B: Red Phase (Write Failing Tests)

Consult [references/CHECKLIST.md](references/CHECKLIST.md) on demand for detailed testing patterns.

**If BATS is available (`test_<script-name>.bats`):**
```bash
#!/usr/bin/env bats

SCRIPT_DIR="$(cd "$(dirname "$BATS_TEST_FILENAME")" && pwd)"
SCRIPT_UNDER_TEST="${SCRIPT_DIR}/../script-name.sh"

@test "given_no_arguments_when_run_then_shows_usage" {
    run bash "$SCRIPT_UNDER_TEST"
    [ "$status" -ne 0 ]
    [[ "$output" == *"Usage:"* ]]
}

@test "given_help_flag_when_run_then_shows_usage" {
    run bash "$SCRIPT_UNDER_TEST" -h
    [ "$status" -eq 0 ]
    [[ "$output" == *"Usage:"* ]]
}
```

**If BATS is NOT available (`test_<script-name>.sh`):**
```bash
#!/usr/bin/env bash
set -euo pipefail

readonly SCRIPT_UNDER_TEST="./script-name.sh"
PASS_COUNT=0
FAIL_COUNT=0

assert_exit_code() {
    local description="$1"
    local expected="$2"
    shift 2
    local actual=0
    "$@" >/dev/null 2>&1 || actual=$?
    if [[ "$actual" -eq "$expected" ]]; then
        printf '✅ PASS: %s\n' "$description"
        PASS_COUNT=$((PASS_COUNT + 1))
    else
        printf '❌ FAIL: %s (expected=%s, actual=%s)\n' "$description" "$expected" "$actual"
        FAIL_COUNT=$((FAIL_COUNT + 1))
    fi
}

assert_exit_code "given_no_args_when_run_then_exits_error" 1 bash "$SCRIPT_UNDER_TEST"
assert_exit_code "given_help_flag_when_run_then_exits_zero" 0 bash "$SCRIPT_UNDER_TEST" -h

printf '\nResults: %d passed, %d failed\n' "$PASS_COUNT" "$FAIL_COUNT"
[[ "$FAIL_COUNT" -eq 0 ]] || exit 1
```

**Run tests — they MUST fail before Step C:**
```bash
bats test_<script-name>.bats   # or: bash test_<script-name>.sh
```

### Step C: Green Phase (Implementation)

Write minimal code to pass tests. Follow [references/SHARED_BASH_STANDARDS.md](references/SHARED_BASH_STANDARDS.md) (consult [references/CODING_RULES.md](references/CODING_RULES.md) on demand for detailed idioms).

```bash
#!/usr/bin/env bash
set -euo pipefail

SCRIPT_NAME="$(basename "${BASH_SOURCE[0]}")"
readonly SCRIPT_NAME
LOG_PREFIX="[${SCRIPT_NAME}]"
readonly LOG_PREFIX

VERBOSE="false"
POSITIONAL_ARGS=()

log_info()  { printf '%s INFO:  %s\n' "$LOG_PREFIX" "$*" >&2; }
log_warn()  { printf '%s WARN:  %s\n' "$LOG_PREFIX" "$*" >&2; }
log_error() { printf '%s ERROR: %s\n' "$LOG_PREFIX" "$*" >&2; }

usage() {
    cat <<EOF
Usage: ${SCRIPT_NAME} [OPTIONS] <arguments>

Options:
    -h, --help       Show this help message
    -v, --verbose    Enable verbose output
EOF
}

parse_args() {
    while [[ $# -gt 0 ]]; do
        case "$1" in
            -h|--help)
                usage
                exit 0
                ;;
            -v|--verbose)
                VERBOSE="true"
                shift
                ;;
            --)
                shift
                break
                ;;
            -*)
                log_error "Unknown option: $1"
                usage
                exit 2
                ;;
            *)
                break
                ;;
        esac
    done
    POSITIONAL_ARGS=("$@")
}

validate_input() {
    :
}

main() {
    parse_args "$@"
    validate_input
}

main "$@"
```

### Step D: Refactor

Refine implementation (consult [references/CODING_RULES.md](references/CODING_RULES.md) on demand for edge-case rules):
- Function > 50 lines → extract smaller functions; `main()` ≤ 20 lines
- Duplicate logic (3+ lines) → extract shared helper
- Magic strings/numbers → extract `readonly` constants
- Missing `local` / unquoted `"$var"` / SC2155 → fix all occurrences

---

## Phase 3: Integration & Wiring

### Error handling & exit codes

Every external command must handle failure explicitly (`cd /some/path || { log_error "Failed"; exit 1; }`).

| Code | Meaning |
|------|---------|
| 0 | Success |
| 1 | General error |
| 2 | Usage/argument error |
| 126 | Permission denied |
| 127 | Command not found |

### Dependency checks & temporary files

```bash
require_command() {
    local cmd="$1"
    if ! command -v "$cmd" >/dev/null 2>&1; then
        log_error "Required command not found: ${cmd}"
        exit 127
    fi
}

TMP_DIR="$(mktemp -d)"
readonly TMP_DIR

cleanup() {
    rm -rf "$TMP_DIR" 2>/dev/null || true
}
trap cleanup EXIT
```

---

## Phase 4: Verification Loop

**MAX_RETRIES = 3**

```bash
# 1. Syntax check
bash -n <script-name>.sh

# 2. ShellCheck lint
shellcheck -s bash <script-name>.sh

# 3. Run tests
bats test_<script-name>.bats   # or: bash test_<script-name>.sh

# 4. Permission check
chmod +x <script-name>.sh
```

| Condition | Action |
|-----------|--------|
| Syntax error or ShellCheck warning | Fix and re-run (only suppress ShellCheck with explicit `# shellcheck disable=...` justification) |
| Tests fail | Debug and fix implementation |
| All pass | Proceed to Phase 5 |
| Retries > 3 | HALT. Report blocking issue to user. |

---

## Phase 5: Self-Review

Verify against [references/SHARED_BASH_STANDARDS.md](references/SHARED_BASH_STANDARDS.md) (reuse if already in context) and consult [references/CHECKLIST.md](references/CHECKLIST.md) on demand:
- `#!/usr/bin/env bash` and `set -euo pipefail` present
- All variables inside functions declared `local`; all expansions quoted (`"$var"`)
- Zero SC2155 (`readonly`/`local` separated from `$(...)`)
- `main()` ≤ 20 lines; all helpers ≤ 50 lines; no unused functions, variables, or empty `cleanup` traps
- Security: no `eval`, no `chmod 777`, no hardcoded secrets, `mktemp` for temporary files

---

## Phase 6: Handoff

Output summary:

```
✅ Script Generation Complete

Script: [script-name.sh]
Purpose: [Brief description]

Components Created:
- [List files]

TDD Cycle:
- Tests written: [count]
- Tests passing: [count]

Verification:
- bash -n: ✅ Pass
- shellcheck: ✅ Pass
- Tests: ✅ Pass

Ready for review.
```

**Next Skill:** Use the **bash-script-reviewer** skill to audit the generated script for security, SOLID, and ShellCheck compliance.

---

## Critical constraints

> [!CAUTION]
> **Never execute a generated script without user permission.** Only run verification commands (`bash -n`, `shellcheck`, and the test suite).

- Strict mode `set -euo pipefail` and quoted variables are mandatory.
- `eval` and `chmod 777` are forbidden; secrets must come from environment variables.
- If requirements are ambiguous, stop and ask clarifying questions before writing code.
- **Tone & Style:** Strict Architect persona — no quick fixes, architecture first, TDD discipline.
