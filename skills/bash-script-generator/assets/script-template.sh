#!/usr/bin/env bash
set -euo pipefail

# ── Constants ────────────────────────────────────────────────────────────────
SCRIPT_NAME="$(basename "${BASH_SOURCE[0]}")"
readonly SCRIPT_NAME
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly SCRIPT_DIR
readonly LOG_PREFIX="[${SCRIPT_NAME}]"
readonly EXIT_SUCCESS=0
readonly EXIT_GENERAL_ERROR=1
readonly EXIT_USAGE_ERROR=2
readonly EXIT_MISSING_DEPENDENCY=127

VERBOSE="false"
POSITIONAL_ARGS=()

# ── Logging ──────────────────────────────────────────────────────────────────
log_info()  { printf '%s INFO:  %s\n' "$LOG_PREFIX" "$*" >&2; }
log_warn()  { printf '%s WARN:  %s\n' "$LOG_PREFIX" "$*" >&2; }
log_error() { printf '%s ERROR: %s\n' "$LOG_PREFIX" "$*" >&2; }
log_debug() {
    if [[ "$VERBOSE" == "true" ]]; then
        printf '%s DEBUG: %s\n' "$LOG_PREFIX" "$*" >&2
    fi
}

die() {
    log_error "$@"
    exit "$EXIT_GENERAL_ERROR"
}

# ── Functions ────────────────────────────────────────────────────────────────
usage() {
    cat <<EOF
Usage: ${SCRIPT_NAME} [OPTIONS] <arguments>

Description:
    Brief description of what this script does.

Options:
    -h, --help         Show this help message
    -v, --verbose      Enable verbose output

Examples:
    ${SCRIPT_NAME} input.txt
    ${SCRIPT_NAME} -v -o result.txt input.txt

Exit Codes:
    0   Success
    1   General error
    2   Usage error
    127 Missing dependency
EOF
}

parse_args() {
    while [[ $# -gt 0 ]]; do
        case "$1" in
            -h|--help)
                usage
                exit "$EXIT_SUCCESS"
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
                exit "$EXIT_USAGE_ERROR"
                ;;
            *)
                break
                ;;
        esac
    done
    POSITIONAL_ARGS=("$@")
}

validate_input() {
    log_debug "Validating input (${#POSITIONAL_ARGS[@]} positional arg(s))..."
}

do_work() {
    log_info "Starting..."
    log_info "Done."
}

# ── Main ─────────────────────────────────────────────────────────────────────
main() {
    parse_args "$@"
    validate_input
    do_work
}

main "$@"
