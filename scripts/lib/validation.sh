#!/usr/bin/env bash

# ==============================================================================
# Validation — Precondition checking for skills, IDEs, scopes, and arguments
# ==============================================================================

is_valid_skill() {
    local skill_path="${1%/}"
    [[ -d "$skill_path" && -f "$skill_path/SKILL.md" ]]
}

validate_ide() {
    local ide="$1"
    local path
    path=$(get_ide_path "$ide" "$DEFAULT_SCOPE")

    if [[ -z "$path" ]]; then
        print_error "Unsupported IDE: $ide"
        echo ""
        echo "Supported IDEs:"
        local i
        for i in $SUPPORTED_IDES; do
            echo "  - $i"
        done
        exit 1
    fi
}

validate_scope() {
    local scope="$1"
    case "$scope" in
        global|project)
            return 0
            ;;
        *)
            print_error "Unsupported scope: $scope"
            echo "Supported scopes: ${SUPPORTED_SCOPES}"
            exit 1
            ;;
    esac
}

validate_option_value() {
    local flag="$1"
    local value="${2:-}"

    if [[ -z "$value" || "$value" == -* ]]; then
        print_error "Option ${flag} requires an argument"
        exit 1
    fi
}

is_managed_skill() {
    local target_dir="${1%/}"
    local skill_name="$2"
    local manifest="${target_dir}/${MANIFEST_FILE}"

    if [[ -f "$manifest" ]]; then
        grep -Fxq "$skill_name" "$manifest"
        return $?
    fi

    is_valid_skill "$SKILLS_DIR/$skill_name"
}
