#!/usr/bin/env bash

# ==============================================================================
# Operations — Install, remove, full-install, status, and skill discovery
# ==============================================================================

extract_skill_description() {
    local skill_md="$1"

    awk '
        BEGIN {
            fm = 0
            in_desc = 0
            desc = ""
            sq = sprintf("%c", 39)
        }
        NR == 1 && /^---[[:space:]]*$/ { fm = 1; next }
        fm == 1 && /^---[[:space:]]*$/ { exit }
        fm == 1 {
            if (in_desc == 1) {
                if (/^[[:space:]]+/ && !/^[[:space:]]*$/) {
                    line = $0
                    sub(/^[[:space:]]+/, "", line)
                    sub(/[[:space:]]+$/, "", line)
                    if (desc == "") desc = line
                    else desc = desc " " line
                    next
                } else if (/^[[:space:]]*$/) {
                    next
                } else {
                    in_desc = 0
                }
            }
            if (/^description:[[:space:]]*/) {
                val = $0
                sub(/^description:[[:space:]]*/, "", val)
                sub(/[[:space:]]+$/, "", val)
                if (val == ">" || val == ">-" || val == "|" || val == "|-") {
                    in_desc = 1
                    desc = ""
                } else {
                    if (length(val) >= 2) {
                        first_ch = substr(val, 1, 1)
                        last_ch = substr(val, length(val), 1)
                        if ((first_ch == "\"" && last_ch == "\"") || (first_ch == sq && last_ch == sq)) {
                            val = substr(val, 2, length(val) - 2)
                        }
                    }
                    desc = val
                    exit
                }
            }
        }
        END { print desc }
    ' "$skill_md"
}

discover_available_skills() {
    local skills=()
    local had_nullglob=0
    shopt -q nullglob && had_nullglob=1
    shopt -s nullglob

    local skill_dir
    for skill_dir in "$SKILLS_DIR"/*; do
        if is_valid_skill "$skill_dir"; then
            skills+=("$(basename "$skill_dir")")
        fi
    done

    if [[ $had_nullglob -eq 0 ]]; then
        shopt -u nullglob
    fi

    if [[ ${#skills[@]} -gt 0 ]]; then
        echo "${skills[@]}"
    fi
}

list_skills() {
    echo "Available skills:"
    echo ""

    if [[ ! -d "$SKILLS_DIR" ]]; then
        print_error "Skills directory not found: $SKILLS_DIR"
        exit 1
    fi

    local had_nullglob=0
    shopt -q nullglob && had_nullglob=1
    shopt -s nullglob

    local skill_dir
    for skill_dir in "$SKILLS_DIR"/*; do
        if is_valid_skill "$skill_dir"; then
            local skill_name
            skill_name=$(basename "$skill_dir")
            local description
            description=$(extract_skill_description "$skill_dir/SKILL.md")

            if [[ -n "$description" ]]; then
                if [[ ${#description} -gt 60 ]]; then
                    printf "  %-30s %s...\n" "$skill_name" "${description:0:60}"
                else
                    printf "  %-30s %s\n" "$skill_name" "$description"
                fi
            else
                printf "  %s\n" "$skill_name"
            fi
        fi
    done

    if [[ $had_nullglob -eq 0 ]]; then
        shopt -u nullglob
    fi
    echo ""
}

trim_whitespace() {
    local val="$1"
    val="${val#"${val%%[![:space:]]*}"}"
    val="${val%"${val##*[![:space:]]}"}"
    echo "$val"
}

get_skills_to_install() {
    local skills_arg="$1"
    local skills_to_install=()

    if [[ -z "$skills_arg" ]]; then
        local discovered
        discovered="$(discover_available_skills)"
        if [[ -n "$discovered" ]]; then
            read -ra skills_to_install <<< "$discovered"
        fi
    else
        local requested_skills
        IFS=',' read -ra requested_skills <<< "$skills_arg"
        local skill
        for skill in "${requested_skills[@]}"; do
            skill="$(trim_whitespace "$skill")"
            [[ -z "$skill" ]] && continue
            local skill_path="$SKILLS_DIR/$skill"

            if is_valid_skill "$skill_path"; then
                skills_to_install+=("$skill")
            elif [[ -d "$skill_path" ]]; then
                print_warning "Skill '$skill' is missing SKILL.md, skipping" >&2
            else
                print_warning "Skill '$skill' not found, skipping" >&2
            fi
        done
    fi

    if [[ ${#skills_to_install[@]} -gt 0 ]]; then
        echo "${skills_to_install[@]}"
    fi
}

record_manifest_entry() {
    local target_dir="${1%/}"
    local skill_name="$2"
    local manifest="${target_dir}/${MANIFEST_FILE}"
    local tmp_manifest

    mkdir -p "$target_dir"
    tmp_manifest="$(mktemp "${target_dir}/.manifest.XXXXXX")"

    if [[ -f "$manifest" ]]; then
        { cat "$manifest"; printf '%s\n' "$skill_name"; } | awk 'NF && !seen[$0]++' | sort > "$tmp_manifest"
    else
        printf '%s\n' "$skill_name" > "$tmp_manifest"
    fi

    mv "$tmp_manifest" "$manifest"
}

remove_manifest_entry() {
    local target_dir="${1%/}"
    local skill_name="$2"
    local manifest="${target_dir}/${MANIFEST_FILE}"
    local tmp_manifest

    [[ ! -f "$manifest" ]] && return 0

    tmp_manifest="$(mktemp "${target_dir}/.manifest.XXXXXX")"
    grep -Fxv "$skill_name" "$manifest" > "$tmp_manifest" || true

    if [[ -s "$tmp_manifest" ]]; then
        mv "$tmp_manifest" "$manifest"
    else
        rm -f "$tmp_manifest" "$manifest"
    fi
}

overlay_shared_for_skill() {
    local skill_name="$1"
    local dest_dir="$2"
    local manifest_path="${REPO_ROOT}/shared/manifest.conf"

    [[ ! -f "$manifest_path" ]] && return 0

    local raw_line
    while IFS= read -r raw_line || [[ -n "$raw_line" ]]; do
        local line
        line="$(trim_whitespace "$raw_line")"
        [[ -z "$line" || "$line" == \#* ]] && continue

        local shared_file target_skill dest_rel_path
        IFS='|' read -r shared_file target_skill dest_rel_path <<< "$line"
        shared_file="$(trim_whitespace "$shared_file")"
        target_skill="$(trim_whitespace "$target_skill")"
        dest_rel_path="$(trim_whitespace "$dest_rel_path")"

        if [[ "$target_skill" == "$skill_name" && -n "$shared_file" && -n "$dest_rel_path" ]]; then
            local src_path="${REPO_ROOT}/shared/${shared_file}"
            local out_path="${dest_dir}/${dest_rel_path}"
            if [[ -f "$src_path" ]]; then
                mkdir -p "$(dirname "$out_path")"
                {
                    printf '<!-- AUTO-GENERATED FROM shared/%s — DO NOT EDIT DIRECTLY. Run ./scripts/sync-shared.sh to update. -->\n\n' "$shared_file"
                    cat "$src_path"
                } > "$out_path"
            fi
        fi
    done < "$manifest_path"
}

check_shared_sync_warning() {
    if [[ "${_SHARED_SYNC_CHECKED:-false}" == "true" ]]; then
        return 0
    fi
    _SHARED_SYNC_CHECKED="true"

    if [[ -f "${INSTALLER_SCRIPT_DIR}/sync-shared.sh" && -f "${REPO_ROOT}/shared/manifest.conf" ]]; then
        if ! bash "${INSTALLER_SCRIPT_DIR}/sync-shared.sh" --check --root "$REPO_ROOT" >/dev/null 2>&1; then
            print_warning "Shared standards have unsynced changes. Run ./scripts/sync-shared.sh to update skill references."
        fi
    fi
}

copy_or_link_skill() {
    local source_dir="$1"
    local dest_dir="$2"
    local use_symlink="$3"

    if [[ "$use_symlink" == "true" ]]; then
        ln -s "$source_dir" "$dest_dir"
    else
        cp -R "$source_dir" "$dest_dir"
        find "$dest_dir" -name '.DS_Store' -delete
        overlay_shared_for_skill "$(basename "$source_dir")" "$dest_dir"
    fi
}

install_single_skill() {
    local skill="$1"
    local source_dir="$2"
    local dest_dir="$3"
    local dry_run="$4"
    local use_symlink="$5"
    local is_replace="$6"

    local mode_suffix=""
    if [[ "$use_symlink" == "true" ]]; then
        mode_suffix=" (symlink)"
    fi

    if [[ "$dry_run" == "true" ]]; then
        local action_verb="install"
        [[ "$is_replace" == "true" ]] && action_verb="replace"
        echo "  Would $action_verb: $skill"
        return 0
    fi

    if [[ "$is_replace" == "true" ]]; then
        safe_remove_dir "$dest_dir"
    fi

    copy_or_link_skill "$source_dir" "$dest_dir" "$use_symlink"
    record_manifest_entry "$(dirname "$dest_dir")" "$skill"

    local past_tense="Installed"
    [[ "$is_replace" == "true" ]] && past_tense="Replaced"
    print_success "${past_tense}${mode_suffix}: $skill"
}

ensure_target_directory() {
    local target_dir="$1"
    local dry_run="$2"

    if [[ ! -d "$target_dir" ]]; then
        if [[ "$dry_run" == "true" ]]; then
            echo "  Would create directory: $target_dir"
        else
            mkdir -p "$target_dir"
            print_success "Created directory: $target_dir"
        fi
    fi
}

print_install_header() {
    local ide="$1"
    local scope="$2"
    local skill_count="$3"
    local target_dir="$4"
    local use_symlink="$5"
    local dry_run="$6"

    echo ""
    print_info "Installing $skill_count skill(s) to $ide ($scope)"
    print_info "Target directory: $target_dir"
    if [[ "$use_symlink" == "true" ]]; then
        print_info "Mode: symbolic links"
    else
        print_info "Mode: copy"
    fi
    echo ""

    if [[ "$dry_run" == "true" ]]; then
        print_warning "DRY RUN - No changes will be made"
        echo ""
    fi
}

print_install_summary() {
    local dry_run="$1"
    local installed_count="$2"
    local replaced_count="$3"
    local skipped_count="$4"

    echo ""
    if [[ "$dry_run" == "true" ]]; then
        print_info "Would install ${installed_count} new, replace ${replaced_count} existing, skip ${skipped_count} skill(s)"
    else
        print_success "Installed ${installed_count} new, replaced ${replaced_count} existing, skipped ${skipped_count} skill(s)"
    fi
}

install_skills() {
    local ide="$1"
    local skills_arg="$2"
    local dry_run="$3"
    local use_symlink="$4"
    local force="$5"
    local scope="${6:-$DEFAULT_SCOPE}"

    local target_dir
    target_dir=$(get_ide_path "$ide" "$scope")

    local skills_output
    skills_output="$(get_skills_to_install "$skills_arg")"

    if [[ -z "$skills_output" ]]; then
        print_error "No valid skills to install"
        exit 1
    fi

    local skills_to_install
    read -ra skills_to_install <<< "$skills_output"

    if [[ ${#skills_to_install[@]} -eq 0 ]]; then
        print_error "No valid skills to install"
        exit 1
    fi

    print_install_header "$ide" "$scope" "${#skills_to_install[@]}" "$target_dir" "$use_symlink" "$dry_run"
    check_shared_sync_warning
    ensure_target_directory "$target_dir" "$dry_run"

    local installed_count=0
    local replaced_count=0
    local skipped_count=0

    local skill
    for skill in "${skills_to_install[@]}"; do
        local source_dir="$SKILLS_DIR/$skill"
        local dest_dir="$target_dir/$skill"

        if [[ -d "$dest_dir" || -L "$dest_dir" ]]; then
            if [[ "$force" == "true" ]]; then
                install_single_skill "$skill" "$source_dir" "$dest_dir" "$dry_run" "$use_symlink" "true"
                replaced_count=$((replaced_count + 1))
            else
                if [[ "$dry_run" == "true" ]]; then
                    echo "  Would skip (already exists): $skill"
                else
                    print_info "Already installed, skipping: $skill"
                fi
                skipped_count=$((skipped_count + 1))
            fi
        else
            install_single_skill "$skill" "$source_dir" "$dest_dir" "$dry_run" "$use_symlink" "false"
            installed_count=$((installed_count + 1))
        fi
    done

    print_install_summary "$dry_run" "$installed_count" "$replaced_count" "$skipped_count"
}

remove_single_skill_entry() {
    local target_dir="$1"
    local entry="$2"
    local skill_name="$3"
    local dry_run="$4"

    if [[ "$dry_run" == "true" ]]; then
        echo "  Would remove: $skill_name"
    else
        safe_remove_dir "$entry"
        remove_manifest_entry "$target_dir" "$skill_name"
        print_success "Removed: $skill_name"
    fi
}

remove_skills() {
    local ide="$1"
    local skills_arg="${2:-}"
    local dry_run="${3:-false}"
    local scope="${4:-$DEFAULT_SCOPE}"

    local target_dir
    target_dir=$(get_ide_path "$ide" "$scope")

    echo ""
    print_info "Removing skills from $ide ($scope)"
    print_info "Target directory: $target_dir"
    echo ""

    if [[ "$dry_run" == "true" ]]; then
        print_warning "DRY RUN - No changes will be made"
        echo ""
    fi

    if [[ ! -d "$target_dir" ]]; then
        print_warning "Target directory does not exist: $target_dir"
        return 0
    fi

    local removed_count=0

    if [[ -n "$skills_arg" ]]; then
        local requested_skills
        IFS=',' read -ra requested_skills <<< "$skills_arg"
        local raw_skill
        for raw_skill in "${requested_skills[@]}"; do
            local skill_name
            skill_name="$(trim_whitespace "$raw_skill")"
            [[ -z "$skill_name" ]] && continue

            local entry="$target_dir/$skill_name"
            if [[ ! -d "$entry" && ! -L "$entry" ]]; then
                print_warning "Skill '$skill_name' is not installed in $ide, skipping"
                continue
            fi

            if is_managed_skill "$target_dir" "$skill_name"; then
                remove_single_skill_entry "$target_dir" "$entry" "$skill_name" "$dry_run"
                removed_count=$((removed_count + 1))
            else
                print_warning "Skipping unmanaged skill: $skill_name"
            fi
        done
    else
        local had_nullglob=0
        shopt -q nullglob && had_nullglob=1
        shopt -s nullglob

        local entry
        for entry in "$target_dir"/*; do
            local entry_name
            entry_name=$(basename "$entry")

            [[ "$entry_name" == "$MANIFEST_FILE" ]] && continue
            [[ ! -d "$entry" && ! -L "$entry" ]] && continue

            if is_managed_skill "$target_dir" "$entry_name"; then
                remove_single_skill_entry "$target_dir" "$entry" "$entry_name" "$dry_run"
                removed_count=$((removed_count + 1))
            else
                print_info "Skipping unmanaged directory: $entry_name"
            fi
        done

        if [[ $had_nullglob -eq 0 ]]; then
            shopt -u nullglob
        fi
    fi

    echo ""
    if [[ "$dry_run" == "true" ]]; then
        print_info "Would remove $removed_count skill(s) from $ide"
    else
        print_success "Removed $removed_count skill(s) from $ide"
    fi
}

full_install() {
    local skills_arg="$1"
    local dry_run="$2"
    local use_symlink="$3"
    local force="$4"
    local scope="${5:-$DEFAULT_SCOPE}"

    echo ""
    print_header "Full Installation — All IDEs ($scope)"
    echo ""

    if [[ "$dry_run" == "true" ]]; then
        print_warning "DRY RUN - No changes will be made"
    fi

    local seen_paths=()
    local ide
    for ide in $SUPPORTED_IDES; do
        local target_dir
        target_dir=$(get_ide_path "$ide" "$scope")

        local already_seen="false"
        if [[ ${#seen_paths[@]} -gt 0 ]]; then
            local seen
            for seen in "${seen_paths[@]}"; do
                if [[ "$seen" == "$target_dir" ]]; then
                    already_seen="true"
                    break
                fi
            done
        fi

        if [[ "$already_seen" == "true" ]]; then
            print_info "Skipping $ide (shares target directory: $target_dir)"
            continue
        fi
        seen_paths+=("$target_dir")

        print_header "$ide → $target_dir"
        install_skills "$ide" "$skills_arg" "$dry_run" "$use_symlink" "$force" "$scope"
    done

    echo ""
    print_header "Full Installation Complete"
}

get_installed_skill_state() {
    local source_dir="$1"
    local dest_dir="$2"

    if [[ -L "$dest_dir" ]]; then
        if [[ -d "$dest_dir" ]]; then
            echo "symlink"
        else
            echo "broken-symlink"
        fi
    elif [[ -d "$dest_dir" ]]; then
        if diff -qr -x '.DS_Store' "$source_dir" "$dest_dir" >/dev/null 2>&1; then
            echo "up-to-date"
        else
            echo "outdated"
        fi
    else
        echo "not installed"
    fi
}

show_ide_status_detail() {
    local ide="$1"
    local scope="$2"
    local target_dir
    target_dir=$(get_ide_path "$ide" "$scope")

    echo ""
    print_header "Status: $ide ($scope) → $target_dir"

    local discovered
    discovered="$(discover_available_skills)"
    local skills=()
    if [[ -n "$discovered" ]]; then
        read -ra skills <<< "$discovered"
    fi

    local up_to_date=0
    local outdated=0
    local symlinks=0
    local broken=0
    local not_installed=0

    if [[ ${#skills[@]} -gt 0 ]]; then
        local skill
        for skill in "${skills[@]}"; do
            local state
            state="$(get_installed_skill_state "$SKILLS_DIR/$skill" "$target_dir/$skill")"
            printf "  %-30s %s\n" "$skill" "$state"
            case "$state" in
                up-to-date)      up_to_date=$((up_to_date + 1)) ;;
                outdated)        outdated=$((outdated + 1)) ;;
                symlink)         symlinks=$((symlinks + 1)) ;;
                broken-symlink)  broken=$((broken + 1)) ;;
                "not installed") not_installed=$((not_installed + 1)) ;;
            esac
        done
    fi

    local unmanaged_count=0
    if [[ -d "$target_dir" ]]; then
        local had_nullglob=0
        shopt -q nullglob && had_nullglob=1
        shopt -s nullglob

        local entry
        for entry in "$target_dir"/*; do
            local entry_name
            entry_name=$(basename "$entry")
            [[ "$entry_name" == "$MANIFEST_FILE" ]] && continue
            [[ ! -d "$entry" && ! -L "$entry" ]] && continue
            if ! is_managed_skill "$target_dir" "$entry_name"; then
                unmanaged_count=$((unmanaged_count + 1))
            fi
        done

        if [[ $had_nullglob -eq 0 ]]; then
            shopt -u nullglob
        fi
    fi

    echo ""
    print_info "Summary: up-to-date=${up_to_date}, outdated=${outdated}, symlink=${symlinks}, broken=${broken}, not_installed=${not_installed}, unmanaged=${unmanaged_count}"
}

show_status() {
    local ide="${1:-}"
    local scope="${2:-$DEFAULT_SCOPE}"

    if [[ -n "$ide" ]]; then
        validate_ide "$ide"
        show_ide_status_detail "$ide" "$scope"
        return 0
    fi

    local discovered
    discovered="$(discover_available_skills)"
    local skills=()
    if [[ -n "$discovered" ]]; then
        read -ra skills <<< "$discovered"
    fi
    local total_skills="${#skills[@]}"

    echo ""
    print_header "Installation Status ($scope)"
    echo ""

    local target_ide
    for target_ide in $SUPPORTED_IDES; do
        local target_dir
        target_dir=$(get_ide_path "$target_ide" "$scope")

        local installed_count=0
        local symlink_count=0
        local outdated_count=0
        local broken_count=0

        if [[ -d "$target_dir" && $total_skills -gt 0 ]]; then
            local skill
            for skill in "${skills[@]}"; do
                local state
                state="$(get_installed_skill_state "$SKILLS_DIR/$skill" "$target_dir/$skill")"
                case "$state" in
                    up-to-date)
                        installed_count=$((installed_count + 1))
                        ;;
                    outdated)
                        installed_count=$((installed_count + 1))
                        outdated_count=$((outdated_count + 1))
                        ;;
                    symlink)
                        installed_count=$((installed_count + 1))
                        symlink_count=$((symlink_count + 1))
                        ;;
                    broken-symlink)
                        broken_count=$((broken_count + 1))
                        ;;
                esac
            done
        fi

        printf "  %-14s %2d/%-2d installed (symlinks: %d, outdated: %d, broken: %d)  %s\n" \
            "$target_ide" "$installed_count" "$total_skills" "$symlink_count" "$outdated_count" "$broken_count" "$target_dir"
    done
    echo ""
}
