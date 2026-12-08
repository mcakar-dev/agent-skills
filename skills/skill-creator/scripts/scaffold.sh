#!/usr/bin/env bash

# ==============================================================================
# Skill Scaffolder
#
# Creates a spec-compliant Agent Skill directory with optional supporting folders.
# By default creates only SKILL.md (no empty directories).
#
# Usage:
#   ./scaffold.sh <skill-name> [--output <dir>] [--with-references] [--with-assets] [--with-scripts] [--full]
# ==============================================================================

set -euo pipefail

readonly DEFAULT_TEMPLATE_REL="../assets/skill-template.md"
readonly EXIT_SUCCESS=0
readonly EXIT_ERROR=1

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly SCRIPT_DIR

log_info() {
    printf '%s\n' "$*" >&2
}

log_error() {
    printf 'Error: %s\n' "$*" >&2
}

usage() {
    local prog
    prog="$(basename "${BASH_SOURCE[0]}")"
    cat << EOF
Usage: ${prog} <skill-name> [OPTIONS]

Scaffold a spec-compliant Agent Skill directory.

OPTIONS:
    --output <dir>      Parent directory where <skill-name>/ is created
                        (default: ./skills if it exists in PWD, else PWD)
    --with-references   Create references/ with starter REFERENCE.md and EXAMPLES.md
    --with-assets       Create assets/ with starter template.md
    --with-scripts      Create scripts/ with starter helper.sh
    --full              Enable --with-references, --with-assets, and --with-scripts
    -h, --help          Show this help message

EXAMPLES:
    ${prog} my-new-skill
    ${prog} my-new-skill --output ./skills --with-references
    ${prog} my-new-skill --output ./skills --full
EOF
}

validate_name() {
    local name="$1"

    if [[ -z "$name" ]]; then
        log_error "Skill name is required"
        usage >&2
        exit "$EXIT_ERROR"
    fi

    if [[ ${#name} -gt 64 ]]; then
        log_error "Name must be 64 characters or less (got ${#name})"
        exit "$EXIT_ERROR"
    fi

    if ! printf '%s' "$name" | grep -Eq '^[a-z0-9]+(-[a-z0-9]+)*$'; then
        log_error "Name '${name}' must use lowercase letters, digits, and single hyphens only"
        exit "$EXIT_ERROR"
    fi

    if printf '%s' "$name" | grep -Eiq '(anthropic|claude)'; then
        log_error "Name cannot contain reserved words (anthropic, claude)"
        exit "$EXIT_ERROR"
    fi
}

default_output_dir() {
    if [[ -d "${PWD}/skills" ]]; then
        printf '%s\n' "${PWD}/skills"
    else
        printf '%s\n' "$PWD"
    fi
}

to_title_case() {
    local slug="$1"
    printf '%s' "$slug" | awk -F'-' '{
        out = ""
        for (i = 1; i <= NF; i++) {
            w = $i
            if (length(w) > 0) {
                w = toupper(substr(w, 1, 1)) substr(w, 2)
            }
            out = (i == 1) ? w : (out " " w)
        }
        print out
    }'
}

write_skill_md() {
    local target_dir="$1"
    local skill_name="$2"
    local with_refs="$3"
    local with_assets="$4"
    local with_scripts="$5"
    local title
    title="$(to_title_case "$skill_name")"

    {
        cat << EOF
---
name: ${skill_name}
description: Performs ${title} tasks. Use when the user requests ${title} assistance.
---

# ${title}

## When to use this skill

Activate when the user wants to:
- Perform ${title} workflows
- Validate or review ${title} outputs

## Workflow

Copy this checklist and track progress:
\`\`\`
${title} Progress:
- [ ] Step 1: Gather inputs and context
- [ ] Step 2: Execute core workflow
- [ ] Step 3: Verify output
\`\`\`

## Step 1: Gather inputs and context

Clarify any ambiguous requirements with the user before proceeding.

## Step 2: Execute core workflow

EOF
        if [[ "$with_scripts" == "true" ]]; then
            cat << 'EOF'
Run the helper utility when needed:
```bash
bash scripts/helper.sh
```

EOF
        fi

        if [[ "$with_assets" == "true" ]]; then
            cat << 'EOF'
Use output template: [assets/template.md](assets/template.md)

EOF
        fi

        cat << 'EOF'
## Step 3: Verify output

Validate outputs against project requirements before handoff.
EOF

        if [[ "$with_refs" == "true" ]]; then
            cat << 'EOF'

## References

- [REFERENCE.md](references/REFERENCE.md) — Detailed rules and technical specifications
- [EXAMPLES.md](references/EXAMPLES.md) — Concrete input/output examples
EOF
        fi
    } > "${target_dir}/SKILL.md"
}

create_structure() {
    local skill_name="$1"
    local output_parent="$2"
    local with_refs="$3"
    local with_assets="$4"
    local with_scripts="$5"

    local target_dir="${output_parent%/}/${skill_name}"

    if [[ -e "$target_dir" ]]; then
        log_error "Target directory already exists: ${target_dir}"
        exit "$EXIT_ERROR"
    fi

    mkdir -p "$target_dir"
    write_skill_md "$target_dir" "$skill_name" "$with_refs" "$with_assets" "$with_scripts"

    if [[ "$with_refs" == "true" ]]; then
        mkdir -p "${target_dir}/references"
        printf '# Reference\n\nDetailed domain rules for `%s`.\n' "$skill_name" > "${target_dir}/references/REFERENCE.md"
        printf '# Examples\n\nConcrete examples for `%s`.\n' "$skill_name" > "${target_dir}/references/EXAMPLES.md"
    fi

    if [[ "$with_assets" == "true" ]]; then
        mkdir -p "${target_dir}/assets"
        printf '# Output Template\n\nReplace placeholders with structured output.\n' > "${target_dir}/assets/template.md"
    fi

    if [[ "$with_scripts" == "true" ]]; then
        mkdir -p "${target_dir}/scripts"
        cat > "${target_dir}/scripts/helper.sh" << 'EOF'
#!/usr/bin/env bash
set -euo pipefail

main() {
    printf 'Helper script ready.\n'
}

main "$@"
EOF
        chmod +x "${target_dir}/scripts/helper.sh"
    fi

    log_info "Created skill '${skill_name}' at: ${target_dir}"
    find "$target_dir" -type f | sort | while IFS= read -r f; do
        log_info "  ${f#"$target_dir"/}"
    done
}

main() {
    local skill_name=""
    local output_dir=""
    local with_refs="false"
    local with_assets="false"
    local with_scripts="false"

    while [[ $# -gt 0 ]]; do
        case "$1" in
            -h|--help)
                usage
                exit "$EXIT_SUCCESS"
                ;;
            --output)
                if [[ -z "${2:-}" || "${2:-}" == -* ]]; then
                    log_error "Option --output requires a directory argument"
                    exit "$EXIT_ERROR"
                fi
                output_dir="$2"
                shift 2
                ;;
            --with-references)
                with_refs="true"
                shift
                ;;
            --with-assets)
                with_assets="true"
                shift
                ;;
            --with-scripts)
                with_scripts="true"
                shift
                ;;
            --full)
                with_refs="true"
                with_assets="true"
                with_scripts="true"
                shift
                ;;
            -*)
                log_error "Unknown option: $1"
                usage >&2
                exit "$EXIT_ERROR"
                ;;
            *)
                if [[ -n "$skill_name" ]]; then
                    log_error "Unexpected argument: $1"
                    usage >&2
                    exit "$EXIT_ERROR"
                fi
                skill_name="$1"
                shift
                ;;
        esac
    done

    validate_name "$skill_name"

    if [[ -z "$output_dir" ]]; then
        output_dir="$(default_output_dir)"
    fi

    create_structure "$skill_name" "$output_dir" "$with_refs" "$with_assets" "$with_scripts"
}

main "$@"
