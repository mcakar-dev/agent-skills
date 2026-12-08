#!/usr/bin/env bash

# ==============================================================================
# Common — Colors, output helpers, and shared utilities
# ==============================================================================

if [[ -t 1 && -z "${NO_COLOR:-}" ]]; then
    RED='\033[0;31m'
    GREEN='\033[0;32m'
    YELLOW='\033[1;33m'
    BLUE='\033[0;34m'
    CYAN='\033[0;36m'
    NC='\033[0m'
else
    RED=''
    GREEN=''
    YELLOW=''
    BLUE=''
    CYAN=''
    NC=''
fi
readonly RED GREEN YELLOW BLUE CYAN NC

print_success() {
    printf '%b %s\n' "${GREEN}✓${NC}" "$1"
}

print_warning() {
    printf '%b %s\n' "${YELLOW}⚠${NC}" "$1"
}

print_error() {
    printf '%b %s\n' "${RED}✗${NC}" "$1" >&2
}

print_info() {
    printf '%b %s\n' "${BLUE}ℹ${NC}" "$1"
}

print_header() {
    printf '%b%s%b\n' "${CYAN}━━━ " "$1" " ━━━${NC}"
}

safe_remove_dir() {
    local raw_target="$1"
    local target="$raw_target"

    while [[ "$target" == */ && "$target" != "/" ]]; do
        target="${target%/}"
    done

    if [[ -z "$target" || "$target" == "/" ]]; then
        print_error "Refusing to remove unsafe path: '${raw_target}'"
        return 1
    fi

    if [[ -L "$target" ]]; then
        rm -f "$target"
    elif [[ -d "$target" ]]; then
        rm -rf "$target"
    fi
}
