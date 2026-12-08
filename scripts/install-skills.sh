#!/usr/bin/env bash
# shellcheck source-path=SCRIPTDIR

# ==============================================================================
# Agent Skills Installer
#
# Installs, removes, and manages agent skills across supported agentic IDEs.
#
# Usage:
#   ./install-skills.sh --ide <ide_name> [--scope global|project] [--skills <s1,s2>] [--link] [--force] [--dry-run]
#   ./install-skills.sh --remove --ide <ide_name> [--scope global|project] [--skills <s1,s2>] [--dry-run]
#   ./install-skills.sh --full-install [--scope global|project] [--skills <s1,s2>] [--link] [--force] [--dry-run]
#   ./install-skills.sh --status [--ide <ide_name>] [--scope global|project]
#   ./install-skills.sh --list
#   ./install-skills.sh --help
#
# Supported IDEs: antigravity (alias: antigravity-ide), gemini, cursor, windsurf, vscode, claude, codex, agents
# ==============================================================================

set -euo pipefail

# ==============================================================================
# Bootstrap
# ==============================================================================

ENTRYPOINT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly ENTRYPOINT_DIR

# shellcheck source=lib/common.sh
source "$ENTRYPOINT_DIR/lib/common.sh"
# shellcheck source=lib/config.sh
source "$ENTRYPOINT_DIR/lib/config.sh"
# shellcheck source=lib/validation.sh
source "$ENTRYPOINT_DIR/lib/validation.sh"
# shellcheck source=lib/operations.sh
source "$ENTRYPOINT_DIR/lib/operations.sh"
# shellcheck source=lib/interactive.sh
source "$ENTRYPOINT_DIR/lib/interactive.sh"

# ==============================================================================
# Help
# ==============================================================================

show_help() {
    cat << EOF
Agent Skills Installer

USAGE:
    $(basename "$0") [--interactive]
    $(basename "$0") --ide <name> [OPTIONS]
    $(basename "$0") --remove --ide <name> [OPTIONS]
    $(basename "$0") --full-install [OPTIONS]
    $(basename "$0") --status [--ide <name>] [--scope <global|project>]
    $(basename "$0") --list

ACTIONS:
    --interactive       Launch interactive wizard (also triggered with no arguments)

    --ide <name>        Install skills to target IDE (incremental, skips existing)
                        Supported: ${SUPPORTED_IDES} (alias: antigravity-ide)

    --remove            Remove managed skills from target IDE
                        Requires: --ide <name> (optionally filter with --skills)

    --full-install      Install skills to ALL supported IDEs

    --status            Show installation status (all IDEs or a specific --ide)

    --list              List available skills and exit

OPTIONS:
    --scope <type>      Installation scope: global (default) or project
                        global:  user home IDE directory (~/.claude/skills, etc.)
                        project: current working directory (.claude/skills, etc.)

    --skills <names>    Comma-separated list of skill names to install or remove
                        If not specified, applies to ALL managed skills

    --force             Force overwrite of existing skills (default: skip existing)

    --link              Create symbolic links instead of copying files
                        (Useful for development, changes reflect immediately)

    --dry-run           Preview changes without modifying the filesystem

    --help              Show this help message

EXAMPLES:
    # Launch interactive wizard
    $(basename "$0")

    # Install all skills to Antigravity (skips already installed)
    $(basename "$0") --ide antigravity

    # Install specific skills into current project's Claude folder
    $(basename "$0") --ide claude --scope project --skills java-code-reviewer,commit-message-generator

    # Force reinstall all skills to Cursor
    $(basename "$0") --ide cursor --force

    # Remove a specific skill from Cursor (preserves third-party skills)
    $(basename "$0") --remove --ide cursor --skills commit-message-generator

    # Check installation status across all IDEs
    $(basename "$0") --status

    # Install to ALL IDEs at once (with symbolic links)
    $(basename "$0") --full-install --link

    # Preview full installation
    $(basename "$0") --full-install --dry-run

    # List available skills
    $(basename "$0") --list

EOF
}

# ==============================================================================
# Main
# ==============================================================================

main() {
    if [[ $# -eq 0 ]]; then
        run_interactive
        return
    fi

    local ide=""
    local skills=""
    local scope="$DEFAULT_SCOPE"
    local scope_set="false"
    local dry_run="false"
    local use_symlink="false"
    local force="false"
    local action="install"
    local action_set="false"

    set_action() {
        local new_action="$1"
        if [[ "$action_set" == "true" && "$action" != "$new_action" ]]; then
            print_error "Conflicting actions: cannot combine --${action} and --${new_action}"
            exit 1
        fi
        action="$new_action"
        action_set="true"
    }

    while [[ $# -gt 0 ]]; do
        case "$1" in
            --interactive)
                set_action "interactive"
                shift
                ;;
            --ide)
                validate_option_value "--ide" "${2:-}"
                ide="$2"
                shift 2
                ;;
            --skills)
                validate_option_value "--skills" "${2:-}"
                skills="$2"
                shift 2
                ;;
            --scope)
                validate_option_value "--scope" "${2:-}"
                validate_scope "$2"
                scope="$2"
                scope_set="true"
                shift 2
                ;;
            --list)
                set_action "list"
                shift
                ;;
            --status)
                set_action "status"
                shift
                ;;
            --remove)
                set_action "remove"
                shift
                ;;
            --full-install)
                set_action "full-install"
                shift
                ;;
            --force)
                force="true"
                shift
                ;;
            --link)
                use_symlink="true"
                shift
                ;;
            --dry-run)
                dry_run="true"
                shift
                ;;
            --help|-h)
                show_help
                exit 0
                ;;
            *)
                print_error "Unknown option: $1"
                echo "Use --help for usage information"
                exit 1
                ;;
        esac
    done

    if [[ "$action" == "interactive" ]]; then
        if [[ -n "$ide" || -n "$skills" || "$scope_set" == "true" || "$dry_run" == "true" || "$use_symlink" == "true" || "$force" == "true" ]]; then
            print_error "Cannot combine --interactive with other options"
            exit 1
        fi
        run_interactive
        return
    fi

    case "$action" in
        list)
            list_skills
            ;;
        status)
            show_status "$ide" "$scope"
            ;;
        remove)
            if [[ -z "$ide" ]]; then
                print_error "Missing required option: --ide (required for --remove)"
                echo "Use --help for usage information"
                exit 1
            fi
            validate_ide "$ide"
            remove_skills "$ide" "$skills" "$dry_run" "$scope"
            ;;
        full-install)
            full_install "$skills" "$dry_run" "$use_symlink" "$force" "$scope"
            ;;
        install)
            if [[ -z "$ide" ]]; then
                print_error "Missing required option: --ide"
                echo "Use --help for usage information"
                exit 1
            fi
            validate_ide "$ide"
            install_skills "$ide" "$skills" "$dry_run" "$use_symlink" "$force" "$scope"
            ;;
    esac
}

main "$@"
