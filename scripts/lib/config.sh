#!/usr/bin/env bash

# ==============================================================================
# Config — Path resolution, IDE mapping, and derived constants
# ==============================================================================

resolve_script_dir() {
    local source_path="$1"
    local script_dir
    script_dir="$(cd "$(dirname "$source_path")" && pwd)"

    if [[ "$(basename "$script_dir")" == "lib" ]]; then
        dirname "$script_dir"
    else
        echo "$script_dir"
    fi
}

INSTALLER_SCRIPT_DIR="$(resolve_script_dir "${BASH_SOURCE[0]}")"
readonly INSTALLER_SCRIPT_DIR

REPO_ROOT="$(dirname "$INSTALLER_SCRIPT_DIR")"
readonly REPO_ROOT

# shellcheck disable=SC2034
readonly SKILLS_DIR="$REPO_ROOT/skills"

# shellcheck disable=SC2034
readonly MANIFEST_FILE=".agent-skills-manifest"
readonly DEFAULT_SCOPE="global"
# shellcheck disable=SC2034
readonly SUPPORTED_SCOPES="global project"
readonly SUPPORTED_IDES="antigravity gemini cursor windsurf vscode claude codex agents"

get_ide_count() {
    local ide_list
    read -ra ide_list <<< "$SUPPORTED_IDES"
    echo "${#ide_list[@]}"
}

IDE_COUNT="$(get_ide_count)"
# shellcheck disable=SC2034
readonly IDE_COUNT
# shellcheck disable=SC2034
readonly ACTION_COUNT=5

get_ide_path() {
    local ide="$1"
    local scope="${2:-$DEFAULT_SCOPE}"
    local project_root="${3:-$PWD}"

    case "$scope" in
        global)
            case "$ide" in
                antigravity|antigravity-ide) echo "$HOME/.gemini/config/skills" ;;
                gemini)      echo "$HOME/.gemini/skills" ;;
                cursor)      echo "$HOME/.cursor/skills" ;;
                windsurf)    echo "$HOME/.codeium/windsurf/skills" ;;
                vscode)      echo "$HOME/.copilot/skills" ;;
                claude)      echo "$HOME/.claude/skills" ;;
                codex)       echo "$HOME/.codex/skills" ;;
                agents)      echo "$HOME/.agents/skills" ;;
                *)           echo "" ;;
            esac
            ;;
        project)
            case "$ide" in
                antigravity|antigravity-ide) echo "${project_root}/.agents/skills" ;;
                gemini)      echo "${project_root}/.gemini/skills" ;;
                cursor)      echo "${project_root}/.cursor/skills" ;;
                windsurf)    echo "${project_root}/.windsurf/skills" ;;
                vscode)      echo "${project_root}/.github/skills" ;;
                claude)      echo "${project_root}/.claude/skills" ;;
                codex)       echo "${project_root}/.codex/skills" ;;
                agents)      echo "${project_root}/.agents/skills" ;;
                *)           echo "" ;;
            esac
            ;;
        *)
            echo ""
            ;;
    esac
}
