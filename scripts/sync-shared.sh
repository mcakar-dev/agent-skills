#!/usr/bin/env bash

# ==============================================================================
# Shared Standards Synchronizer
#
# Distributes Single Source of Truth files from shared/ into target skill
# references/ directories according to shared/manifest.conf.
#
# Usage:
#   ./sync-shared.sh [--sync] [--root <dir>]
#   ./sync-shared.sh --check [--root <dir>]
#   ./sync-shared.sh --list [--root <dir>]
#   ./sync-shared.sh --help
# ==============================================================================

set -euo pipefail

SYNC_SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly SYNC_SCRIPT_DIR

# shellcheck source-path=SCRIPTDIR
# shellcheck source=lib/common.sh
source "$SYNC_SCRIPT_DIR/lib/common.sh"

TMP_SYNC_DIR=""
cleanup_tmp() {
    if [[ -n "${TMP_SYNC_DIR:-}" && -d "$TMP_SYNC_DIR" ]]; then
        rm -rf "$TMP_SYNC_DIR"
    fi
}
trap cleanup_tmp EXIT

show_help() {
    cat << EOF
Shared Standards Synchronizer

USAGE:
    $(basename "$0") [--sync] [--root <dir>]
    $(basename "$0") --check [--root <dir>]
    $(basename "$0") --list [--root <dir>]

OPTIONS:
    --sync          Sync shared/ files into target skill references/ (default)
    --check         Check if skill references/ match shared/ without writing (exits 1 on drift)
    --list          Print manifest mappings and exit
    --root <dir>    Override repository root directory
    --help, -h      Show this help message

EOF
}

render_shared_file() {
    local shared_file="$1"
    local src_path="$2"
    local out_path="$3"

    {
        printf '<!-- AUTO-GENERATED FROM shared/%s — DO NOT EDIT DIRECTLY. Run ./scripts/sync-shared.sh to update. -->\n\n' "$shared_file"
        cat "$src_path"
    } > "$out_path"
}

trim_line() {
    local val="$1"
    val="${val#"${val%%[![:space:]]*}"}"
    val="${val%"${val##*[![:space:]]}"}"
    echo "$val"
}

run_manifest() {
    local mode="$1"
    local root_dir="${2%/}"
    local shared_dir="${root_dir}/shared"
    local skills_dir="${root_dir}/skills"
    local manifest_path="${shared_dir}/manifest.conf"

    if [[ ! -f "$manifest_path" ]]; then
        print_error "Manifest not found: $manifest_path"
        exit 1
    fi

    TMP_SYNC_DIR="$(mktemp -d)"

    local total=0
    local updated=0
    local unchanged=0
    local drifted=0

    while IFS= read -r raw_line || [[ -n "$raw_line" ]]; do
        local line
        line="$(trim_line "$raw_line")"
        [[ -z "$line" || "$line" == \#* ]] && continue

        local shared_file target_skill dest_rel_path
        IFS='|' read -r shared_file target_skill dest_rel_path <<< "$line"
        shared_file="$(trim_line "$shared_file")"
        target_skill="$(trim_line "$target_skill")"
        dest_rel_path="$(trim_line "$dest_rel_path")"

        if [[ -z "$shared_file" || -z "$target_skill" || -z "$dest_rel_path" ]]; then
            print_error "Malformed manifest entry: $raw_line"
            exit 1
        fi

        local src_path="${shared_dir}/${shared_file}"
        local skill_dir="${skills_dir}/${target_skill}"
        local dest_path="${skill_dir}/${dest_rel_path}"

        if [[ ! -f "$src_path" ]]; then
            print_error "Shared source missing: $src_path"
            exit 1
        fi

        if [[ ! -d "$skill_dir" ]]; then
            print_error "Target skill directory missing: $skill_dir"
            exit 1
        fi

        total=$((total + 1))

        if [[ "$mode" == "list" ]]; then
            printf "  shared/%-30s -> skills/%s/%s\n" "$shared_file" "$target_skill" "$dest_rel_path"
            continue
        fi

        local rendered_file="${TMP_SYNC_DIR}/rendered_${total}.md"
        render_shared_file "$shared_file" "$src_path" "$rendered_file"

        if [[ "$mode" == "check" ]]; then
            if [[ ! -f "$dest_path" ]]; then
                print_error "Missing synced file: skills/${target_skill}/${dest_rel_path}"
                drifted=$((drifted + 1))
            elif ! cmp -s "$rendered_file" "$dest_path"; then
                print_error "Out of sync: skills/${target_skill}/${dest_rel_path} (differs from shared/${shared_file})"
                drifted=$((drifted + 1))
            fi
        else
            mkdir -p "$(dirname "$dest_path")"
            if [[ -f "$dest_path" ]] && cmp -s "$rendered_file" "$dest_path"; then
                unchanged=$((unchanged + 1))
            else
                cp "$rendered_file" "$dest_path"
                print_success "Synced: skills/${target_skill}/${dest_rel_path}"
                updated=$((updated + 1))
            fi
        fi
    done < "$manifest_path"

    if [[ "$mode" == "list" ]]; then
        return 0
    elif [[ "$mode" == "check" ]]; then
        if [[ "$drifted" -gt 0 ]]; then
            print_error "${drifted}/${total} shared reference(s) out of sync. Run ./scripts/sync-shared.sh"
            return 1
        fi
        print_success "All ${total} shared reference(s) are in sync."
        return 0
    else
        print_info "Sync complete: ${updated} updated, ${unchanged} unchanged (${total} total)."
        return 0
    fi
}

main() {
    local mode="sync"
    local root_dir
    root_dir="$(dirname "$SYNC_SCRIPT_DIR")"

    while [[ $# -gt 0 ]]; do
        case "$1" in
            --sync)
                mode="sync"
                shift
                ;;
            --check)
                mode="check"
                shift
                ;;
            --list)
                mode="list"
                shift
                ;;
            --root)
                if [[ -z "${2:-}" || "${2:-}" == -* ]]; then
                    print_error "Option --root requires a directory argument"
                    exit 1
                fi
                root_dir="$2"
                shift 2
                ;;
            --help|-h)
                show_help
                exit 0
                ;;
            *)
                print_error "Unknown option: $1"
                echo "Use --help for usage information" >&2
                exit 1
                ;;
        esac
    done

    run_manifest "$mode" "$root_dir"
}

main "$@"
