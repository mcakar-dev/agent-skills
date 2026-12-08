<!-- AUTO-GENERATED FROM shared/bash-standards.md — DO NOT EDIT DIRECTLY. Run ./scripts/sync-shared.sh to update. -->

# Shared Bash Scripting Standards

Canonical shell scripting, security, cleanliness, and review standards shared across Bash script generation and review skills.

---

## 1. Mandatory Header & Layout

```bash
#!/usr/bin/env bash
set -euo pipefail
```

- Always use `#!/usr/bin/env bash` (hardcoded `#!/bin/bash` is `[MINOR]`; missing shebang is `[MAJOR]`).
- Always enable `set -euo pipefail` (`[CRITICAL]` if `set -e` / strict mode is missing).
- Canonical order: Constants (`readonly`) -> Logging -> Cleanup (`trap` only if managing real resources) -> Helper functions -> `main()` -> `main "$@"`.

---

## 2. Variable Discipline & ShellCheck Safety

- **Quote every variable expansion:** `"$var"`, `"${arr[@]}"` (`[CRITICAL]` if unquoted).
- **Use `local` inside every function** (`[MAJOR]` if omitted).
- **Declare constants `readonly` in `UPPER_SNAKE_CASE`**.
- **Avoid SC2155:** Never combine `local` or `readonly` with a command substitution (`$(...)`) on the same line, because it masks the command's exit status.

```bash
# BAD (SC2155 — masks non-zero exit code)
readonly SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
local output="$(run_cmd)"

# GOOD
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly SCRIPT_DIR
local output
output="$(run_cmd)"
```

- **Avoid `((count++))` traps under `set -e`:** When `count=0`, `((count++))` evaluates to `0` and exits `1` under `set -e`. Use `count=$((count + 1))` or `((count++)) || true`.
- **Safe `shopt -s nullglob`:** Guard directory globs (`for entry in "$dir"/*`) with `nullglob` so empty directories do not yield a literal `*`.

---

## 3. Trailing-Slash Symlink & Deletion Safety

On POSIX/macOS/Linux, appending `/` to a symlink path causes `[[ -L "$path" ]]` to dereference the link and evaluate to `false`.

```bash
# BAD — trailing '/' breaks -L detection and fails to match broken symlinks
for dir in "$target"/*/; do ... done

# GOOD — strip trailing slash before testing -L or deleting
for entry in "$target"/*; do
    entry="${entry%/}"
    if [[ -L "$entry" ]]; then
        rm -f "$entry"
    elif [[ -d "$entry" ]]; then
        rm -rf "$entry"
    fi
done
```

---

## 4. Structure, Portability & Clean Code

- **Single Responsibility (SRP):** Keep `main()` ≤ 20 lines (orchestrator only) and helper functions ≤ 50 lines (`[MAJOR]` if exceeded).
- **POSIX function syntax:** Use `my_func() { ... }` rather than `function my_func() { ... }`.
- **Use `case` instead of regex or chained `||` checks** for discrete option/string matching.
- **Use `printf` instead of `echo -e`** for portable formatted output; send logs to `stderr` (`>&2`) and machine output to `stdout`.
- **Split input tokens safely:** Use `read -ra tokens <<< "$input"` instead of unquoted `for tok in $input` to prevent glob expansion (`*`).
- **Bash 3.2 Portability (macOS `/bin/bash`):** When scripts target both macOS and Linux, avoid Bash 4+ features (`declare -A`, `mapfile`/`readarray`, `${var,,}`), and check `[[ ${#arr[@]} -gt 0 ]]` before expanding `"${arr[@]}"` under `set -u`.
- **YAGNI:** Remove unused functions, parameters, and empty `cleanup() { :; }` placeholders.
- **KISS:** Avoid useless `cat file | grep`, unnecessary `$(echo "$var")` subshells, and single-use wrapper functions.

---

## 5. Security Rules (`[CRITICAL]`)

| Rule | Bad | Good |
|------|-----|------|
| Unquoted variables | `rm $file` | `rm -- "$file"` |
| `eval` usage | `eval "$cmd"` | Command arrays: `"${cmd[@]}"` |
| Unsafe temp paths | `tmp=/tmp/work` | `tmp="$(mktemp)"` / `mktemp -d` + `trap` |
| World-writable permissions | `chmod 777 script.sh` | `chmod 755` or `700` |
| Hardcoded secrets | `TOKEN="abc"` | `"${TOKEN:?TOKEN is required}"` |
| Unguarded `rm -rf` | `rm -rf $DIR/*` | `rm -rf "${DIR:?}/"*` |

---

## 6. Unified Severity Reference

| Finding | Severity | Category |
|---------|----------|----------|
| Unquoted `$variable`, `eval`, unsafe `rm`/temp, hardcoded secret | `CRITICAL` | Security |
| Missing `set -euo pipefail` | `CRITICAL` | Error Handling |
| Missing `local`, function > 50 lines, `main()` > 20 lines | `MAJOR` | Clean Code / SRP |
| Duplicate 3+ line blocks, magic numbers/strings | `MAJOR` | DRY / Clean Code |
| Missing shebang, silent `cd`, missing `trap` cleanup, SC2155 | `MAJOR` | Error Handling |
| Hardcoded `#!/bin/bash`, line > 120 chars, unused code, useless `cat` | `MINOR` | Style / KISS / YAGNI |
