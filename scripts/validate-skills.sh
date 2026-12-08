#!/usr/bin/env bash

# ==============================================================================
# Agent Skills Validator
#
# Validates all skills (or a single skill) against structural, frontmatter,
# budget, link, orphan, code-fence, hygiene, leak, and shared-sync rules.
#
# Usage:
#   ./validate-skills.sh [--skill <name>] [--skills-dir <dir>] [--max-lines <N>] [--skip-shared-check] [--skip-readme-check]
#   ./validate-skills.sh --help
# ==============================================================================

set -euo pipefail

VAL_SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly VAL_SCRIPT_DIR

# shellcheck source-path=SCRIPTDIR
# shellcheck source=lib/common.sh
source "$VAL_SCRIPT_DIR/lib/common.sh"

DEFAULT_REPO_ROOT="$(dirname "$VAL_SCRIPT_DIR")"
readonly DEFAULT_REPO_ROOT

TOTAL_ERRORS=0
SKILLS_CHECKED=0

show_help() {
    cat << EOF
Agent Skills Validator

USAGE:
    $(basename "$0") [OPTIONS]

OPTIONS:
    --skill <name>          Validate only the specified skill directory
    --skills-dir <dir>      Override skills root directory (default: <repo>/skills)
    --max-lines <N>         Override SKILL.md max line limit (default: 500)
    --skip-shared-check     Skip running scripts/sync-shared.sh --check
    --skip-readme-check     Skip checking README.md Available Skills catalog parity
    --help, -h              Show this help message

CHECKS:
    [FRONTMATTER]   SKILL.md exists, valid name/description, matches directory, no reserved words
    [LINES]         SKILL.md line count <= max-lines (default 500)
    [HYGIENE]       No .DS_Store files, no empty directories, only standard subdirs (references/assets/scripts)
    [LINK]          All relative Markdown links resolve to existing files
    [ORPHAN]        All files in references/, assets/, scripts/ are referenced from SKILL.md
    [FENCE]         Balanced code fences with no broken nested same-length backtick fences
    [LEAK]          No private/internal leaks (Rules for Agent, pf-node-medisa, mcakar-dev)
    [SYNC]          shared/ standards are in sync with skill references/
    [README]        README.md Available Skills table matches skills/ directory contents

EOF
}

report_issue() {
    local skill_name="$1"
    local category="$2"
    local message="$3"
    printf '  [%s] %s: %s\n' "$category" "$skill_name" "$message" >&2
    TOTAL_ERRORS=$((TOTAL_ERRORS + 1))
}

array_has_item() {
    local needle="$1"
    shift
    local item
    for item in "$@"; do
        if [[ "$item" == "$needle" ]]; then
            return 0
        fi
    done
    return 1
}

normalize_rel_path() {
    local base_dir="$1"
    local target="$2"
    local combined="${base_dir}/${target}"
    local parts=()
    local IFS='/'
    local raw_parts
    read -ra raw_parts <<< "$combined"

    if [[ ${#raw_parts[@]} -gt 0 ]]; then
        local seg
        for seg in "${raw_parts[@]}"; do
            if [[ -z "$seg" || "$seg" == "." ]]; then
                continue
            elif [[ "$seg" == ".." ]]; then
                if [[ ${#parts[@]} -gt 0 ]]; then
                    unset 'parts[${#parts[@]}-1]'
                    if [[ ${#parts[@]} -gt 0 ]]; then
                        parts=("${parts[@]}")
                    fi
                else
                    echo "__ESCAPE__"
                    return 0
                fi
            else
                parts+=("$seg")
            fi
        done
    fi

    if [[ ${#parts[@]} -eq 0 ]]; then
        echo ""
    else
        local out=""
        local seg
        for seg in "${parts[@]}"; do
            if [[ -z "$out" ]]; then
                out="$seg"
            else
                out="${out}/${seg}"
            fi
        done
        echo "$out"
    fi
}

parse_frontmatter_field() {
    local skill_md="$1"
    local field="$2"

    awk -v target="$field" '
        BEGIN {
            fm = 0
            in_field = 0
            has_fm = 0
            val = ""
            sq = sprintf("%c", 39)
        }
        NR == 1 && /^---[[:space:]]*$/ { fm = 1; has_fm = 1; next }
        fm == 1 && /^---[[:space:]]*$/ { exit }
        fm == 1 {
            if (in_field == 1) {
                if (/^[[:space:]]+/ && !/^[[:space:]]*$/) {
                    line = $0
                    sub(/^[[:space:]]+/, "", line)
                    sub(/[[:space:]]+$/, "", line)
                    if (val == "") val = line
                    else val = val " " line
                    next
                } else if (/^[[:space:]]*$/) {
                    next
                } else {
                    in_field = 0
                }
            }
            if ($0 ~ ("^" target ":[[:space:]]*")) {
                raw = $0
                sub("^" target ":[[:space:]]*", "", raw)
                sub(/[[:space:]]+$/, "", raw)
                if (raw == ">" || raw == ">-" || raw == "|" || raw == "|-") {
                    in_field = 1
                    val = ""
                } else {
                    if (length(raw) >= 2) {
                        fc = substr(raw, 1, 1)
                        lc = substr(raw, length(raw), 1)
                        if ((fc == "\"" && lc == "\"") || (fc == sq && lc == sq)) {
                            raw = substr(raw, 2, length(raw) - 2)
                        }
                    }
                    val = raw
                    exit
                }
            }
        }
        END {
            if (has_fm == 0) print "__NO_FM__"
            else print val
        }
    ' "$skill_md"
}

check_frontmatter() {
    local skill_dir="$1"
    local skill_name="$2"
    local skill_md="${skill_dir}/SKILL.md"

    if [[ ! -f "$skill_md" ]]; then
        report_issue "$skill_name" "FRONTMATTER" "Missing SKILL.md"
        return 1
    fi

    local fm_name
    fm_name="$(parse_frontmatter_field "$skill_md" "name")"
    if [[ "$fm_name" == "__NO_FM__" ]]; then
        report_issue "$skill_name" "FRONTMATTER" "SKILL.md missing YAML frontmatter block"
        return 0
    fi

    if [[ -z "$fm_name" ]]; then
        report_issue "$skill_name" "FRONTMATTER" "Missing required 'name' field"
    else
        if [[ "$fm_name" != "$skill_name" ]]; then
            report_issue "$skill_name" "FRONTMATTER" "Frontmatter name '${fm_name}' does not match directory '${skill_name}'"
        fi
        if [[ ${#fm_name} -gt 64 ]]; then
            report_issue "$skill_name" "FRONTMATTER" "Name exceeds 64 characters (${#fm_name})"
        fi
        if ! grep -Eq '^[a-z0-9]+(-[a-z0-9]+)*$' <<< "$fm_name"; then
            report_issue "$skill_name" "FRONTMATTER" "Invalid name '${fm_name}' (must match ^[a-z0-9]+(-[a-z0-9]+)*$)"
        fi
        if grep -Eiq '(anthropic|claude)' <<< "$fm_name"; then
            report_issue "$skill_name" "FRONTMATTER" "Name '${fm_name}' contains reserved word (anthropic/claude)"
        fi
    fi

    local fm_desc
    fm_desc="$(parse_frontmatter_field "$skill_md" "description")"
    if [[ -z "$fm_desc" ]]; then
        report_issue "$skill_name" "FRONTMATTER" "Missing required 'description' field"
    elif [[ ${#fm_desc} -gt 1024 ]]; then
        report_issue "$skill_name" "FRONTMATTER" "Description exceeds 1024 characters (${#fm_desc})"
    fi
}

check_line_budget() {
    local skill_dir="$1"
    local skill_name="$2"
    local max_lines="$3"
    local skill_md="${skill_dir}/SKILL.md"

    [[ ! -f "$skill_md" ]] && return 0

    local line_count
    line_count="$(wc -l < "$skill_md" | awk '{print $1}')"
    if [[ "$line_count" -gt "$max_lines" ]]; then
        report_issue "$skill_name" "LINES" "SKILL.md has ${line_count} lines (limit: ${max_lines})"
    fi
}

check_hygiene() {
    local skill_dir="$1"
    local skill_name="$2"

    local ds_file
    while IFS= read -r ds_file; do
        [[ -z "$ds_file" ]] && continue
        report_issue "$skill_name" "HYGIENE" "Forbidden OS metadata file: ${ds_file#"$skill_dir"/}"
    done < <(find "$skill_dir" -name '.DS_Store')

    local empty_dir
    while IFS= read -r empty_dir; do
        [[ -z "$empty_dir" ]] && continue
        if [[ "$empty_dir" == "$skill_dir" ]]; then
            report_issue "$skill_name" "HYGIENE" "Skill directory is empty"
        else
            report_issue "$skill_name" "HYGIENE" "Empty directory: ${empty_dir#"$skill_dir"/}/"
        fi
    done < <(find "$skill_dir" -type d -empty)

    local had_nullglob=0
    shopt -q nullglob && had_nullglob=1
    shopt -s nullglob

    local entry
    for entry in "$skill_dir"/*; do
        if [[ -d "$entry" ]]; then
            local sub_name
            sub_name="$(basename "$entry")"
            case "$sub_name" in
                references|assets|scripts) ;;
                *)
                    report_issue "$skill_name" "HYGIENE" "Non-standard directory '${sub_name}/' (allowed: references/, assets/, scripts/)"
                    ;;
            esac
        fi
    done

    if [[ $had_nullglob -eq 0 ]]; then
        shopt -u nullglob
    fi
}

extract_markdown_links() {
    local md_file="$1"

    awk '
        BEGIN {
            in_fence = 0
            fchar = ""
            flen = 0
            bt = sprintf("%c", 96)
        }
        {
            line = $0
            # Track fenced code blocks so we ignore links inside code examples
            if (in_fence == 0) {
                if (match(line, /^[ ]{0,3}(`{3,}|~{3,})/)) {
                    fence_part = substr(line, RSTART, RLENGTH)
                    gsub(/^[ ]+/, "", fence_part)
                    fc = substr(fence_part, 1, 1)
                    fl = length(fence_part)
                    info = substr(line, RSTART + RLENGTH)
                    if (!(fc == bt && index(info, bt) > 0)) {
                        in_fence = 1
                        fchar = fc
                        flen = fl
                        next
                    }
                }
            } else {
                if (match(line, /^[ ]{0,3}(`{3,}|~{3,})[[:space:]]*$/)) {
                    fence_part = substr(line, RSTART, RLENGTH)
                    gsub(/^[ ]+/, "", fence_part)
                    gsub(/[[:space:]]+$/, "", fence_part)
                    if (substr(fence_part, 1, 1) == fchar && length(fence_part) >= flen) {
                        in_fence = 0
                        fchar = ""
                        flen = 0
                    }
                }
                next
            }

            # Strip inline backtick spans to avoid false positives on syntax examples
            cleaned = ""
            rest = line
            while (length(rest) > 0) {
                pos = index(rest, bt)
                if (pos == 0) {
                    cleaned = cleaned rest
                    break
                }
                cleaned = cleaned substr(rest, 1, pos - 1)
                after = substr(rest, pos + 1)
                end_pos = index(after, bt)
                if (end_pos == 0) {
                    cleaned = cleaned substr(rest, pos)
                    break
                }
                rest = substr(after, end_pos + 1)
            }

            # Find all [label](target) links in cleaned line
            scan = cleaned
            while (match(scan, /\[[^][]+\]\([^()]+\)/)) {
                token = substr(scan, RSTART, RLENGTH)
                scan = substr(scan, RSTART + RLENGTH)
                open_p = index(token, "](")
                if (open_p > 0) {
                    target = substr(token, open_p + 2, length(token) - open_p - 2)
                    print NR "|" target
                }
            }
        }
    ' "$md_file"
}

is_external_or_placeholder_link() {
    local target="$1"
    case "$target" in
        http://*|https://*|mailto:*|file://*|\#*|data:*)
            return 0
            ;;
        URL|url|*\<*|*\>*|*\{\{*|*\}\}*)
            return 0
            ;;
    esac
    return 1
}

strip_link_title_and_fragment() {
    local target="$1"
    target="${target#"${target%%[![:space:]]*}"}"
    target="${target%"${target##*[![:space:]]}"}"
    # Remove optional title: path "title"
    if [[ "$target" == *" \""* ]]; then
        target="${target%% \"*}"
    elif [[ "$target" == *" '"* ]]; then
        target="${target%% \'*}"
    fi
    # Strip #fragment
    target="${target%%\#*}"
    echo "$target"
}

check_links() {
    local skill_dir="$1"
    local skill_name="$2"

    local md_file
    while IFS= read -r md_file; do
        [[ -z "$md_file" ]] && continue
        local md_dir
        md_dir="$(dirname "$md_file")"
        local rel_md="${md_file#"$skill_dir"/}"

        local link_entry
        while IFS= read -r link_entry; do
            [[ -z "$link_entry" ]] && continue
            local line_no="${link_entry%%|*}"
            local raw_target="${link_entry#*|}"
            local target
            target="$(strip_link_title_and_fragment "$raw_target")"

            [[ -z "$target" ]] && continue
            is_external_or_placeholder_link "$target" && continue

            local resolved="${md_dir}/${target}"
            if [[ ! -e "$resolved" ]]; then
                report_issue "$skill_name" "LINK" "${rel_md}:${line_no} broken link target '${raw_target}'"
            fi
        done < <(extract_markdown_links "$md_file")
    done < <(find "$skill_dir" -type f -name '*.md' | sort)
}

extract_referenced_paths_from_md() {
    local md_file="$1"
    local skill_dir="$2"
    local md_rel_dir
    md_rel_dir="$(dirname "${md_file#"$skill_dir"/}")"
    [[ "$md_rel_dir" == "." ]] && md_rel_dir=""

    # 1. All Markdown link targets (including inside code blocks if any, or normal text)
    local link_entry
    while IFS= read -r link_entry; do
        [[ -z "$link_entry" ]] && continue
        local raw_target="${link_entry#*|}"
        local target
        target="$(strip_link_title_and_fragment "$raw_target")"
        [[ -z "$target" ]] && continue
        is_external_or_placeholder_link "$target" && continue

        local norm
        norm="$(normalize_rel_path "$md_rel_dir" "$target")"
        if [[ -n "$norm" && "$norm" != "__ESCAPE__" && -e "${skill_dir}/${norm}" ]]; then
            echo "$norm"
        fi
    done < <(extract_markdown_links "$md_file")

    # 2. Direct path tokens matching references/..., assets/..., scripts/... anywhere in text
    local token
    while IFS= read -r token; do
        [[ -z "$token" ]] && continue
        local norm
        norm="$(normalize_rel_path "" "$token")"
        if [[ -n "$norm" && "$norm" != "__ESCAPE__" && -e "${skill_dir}/${norm}" ]]; then
            echo "$norm"
        fi
    done < <(grep -Eo '(references|assets|scripts)/[A-Za-z0-9._/-]+' "$md_file" || true)
}

check_orphans() {
    local skill_dir="$1"
    local skill_name="$2"
    local skill_md="${skill_dir}/SKILL.md"

    [[ ! -f "$skill_md" ]] && return 0

    local support_files=()
    local f
    while IFS= read -r f; do
        [[ -z "$f" ]] && continue
        support_files+=("${f#"$skill_dir"/}")
    done < <(find "$skill_dir" -type f \( -path "${skill_dir}/references/*" -o -path "${skill_dir}/assets/*" -o -path "${skill_dir}/scripts/*" \) ! -name '.DS_Store' | sort)

    [[ ${#support_files[@]} -eq 0 ]] && return 0

    local queue=("SKILL.md")
    local visited_md=()
    local reachable_files=()

    while [[ ${#queue[@]} -gt 0 ]]; do
        local current="${queue[0]}"
        unset 'queue[0]'
        if [[ ${#queue[@]} -gt 0 ]]; then
            queue=("${queue[@]}")
        else
            queue=()
        fi

        if [[ ${#visited_md[@]} -gt 0 ]] && array_has_item "$current" "${visited_md[@]}"; then
            continue
        fi
        visited_md+=("$current")

        local abs_current="${skill_dir}/${current}"
        [[ ! -f "$abs_current" ]] && continue

        local ref_path
        while IFS= read -r ref_path; do
            [[ -z "$ref_path" ]] && continue
            if [[ ${#reachable_files[@]} -eq 0 ]] || ! array_has_item "$ref_path" "${reachable_files[@]}"; then
                reachable_files+=("$ref_path")
            fi
            if [[ "$ref_path" == *.md ]]; then
                if [[ ${#visited_md[@]} -eq 0 ]] || ! array_has_item "$ref_path" "${visited_md[@]}"; then
                    queue+=("$ref_path")
                fi
            fi
        done < <(extract_referenced_paths_from_md "$abs_current" "$skill_dir")
    done

    local sf
    for sf in "${support_files[@]}"; do
        if [[ ${#reachable_files[@]} -eq 0 ]] || ! array_has_item "$sf" "${reachable_files[@]}"; then
            report_issue "$skill_name" "ORPHAN" "Unreferenced supporting file: ${sf}"
        fi
    done
}

check_fences() {
    local skill_dir="$1"
    local skill_name="$2"

    local md_file
    while IFS= read -r md_file; do
        [[ -z "$md_file" ]] && continue
        local rel_md="${md_file#"$skill_dir"/}"

        local fence_err
        while IFS= read -r fence_err; do
            [[ -z "$fence_err" ]] && continue
            report_issue "$skill_name" "FENCE" "${rel_md}:${fence_err}"
        done < <(awk '
            BEGIN {
                in_fence = 0
                fchar = ""
                flen = 0
                open_line = 0
                bt = sprintf("%c", 96)
            }
            {
                if (match($0, /^[ ]{0,3}(`{3,}|~{3,})/)) {
                    fence_part = substr($0, RSTART, RLENGTH)
                    gsub(/^[ ]+/, "", fence_part)
                    fc = substr(fence_part, 1, 1)
                    fl = length(fence_part)
                    rest = substr($0, RSTART + RLENGTH)

                    if (in_fence == 0) {
                        # Backtick fence info string cannot contain backticks (inline code span)
                        if (!(fc == bt && index(rest, bt) > 0)) {
                            in_fence = 1
                            fchar = fc
                            flen = fl
                            open_line = NR
                        }
                    } else if (fc == fchar) {
                        if (rest ~ /^[[:space:]]*$/ && fl >= flen) {
                            in_fence = 0
                            fchar = ""
                            flen = 0
                            open_line = 0
                        } else if (fc == bt && fl == flen && rest !~ /^[[:space:]]*$/) {
                            print NR " Broken nested backtick fence of length " fl " inside open fence from line " open_line
                            in_fence = 0
                            fchar = ""
                            flen = 0
                            open_line = 0
                        }
                    }
                }
            }
            END {
                if (in_fence == 1) {
                    print open_line " Unclosed code fence"
                }
            }
        ' "$md_file")
    done < <(find "$skill_dir" -type f -name '*.md' | sort)
}

check_leaks() {
    local skill_dir="$1"
    local skill_name="$2"
    local patterns=("Rules for Agent" "pf-node-medisa" "mcakar-dev")

    local file
    while IFS= read -r file; do
        [[ -z "$file" ]] && continue
        local rel_file="${file#"$skill_dir"/}"
        local pattern
        for pattern in "${patterns[@]}"; do
            local match_lines
            match_lines="$(grep -nF "$pattern" "$file" | cut -d: -f1 | tr '\n' ',' | sed 's/,$//' || true)"
            if [[ -n "$match_lines" ]]; then
                report_issue "$skill_name" "LEAK" "${rel_file} (line(s) ${match_lines}) contains private/personal reference '${pattern}'"
            fi
        done
    done < <(find "$skill_dir" -type f ! -name '.DS_Store' | sort)
}

validate_single_skill() {
    local skill_dir="${1%/}"
    local max_lines="$2"
    local skill_name
    skill_name="$(basename "$skill_dir")"

    SKILLS_CHECKED=$((SKILLS_CHECKED + 1))

    local before_errors="$TOTAL_ERRORS"
    check_frontmatter "$skill_dir" "$skill_name"
    check_line_budget "$skill_dir" "$skill_name" "$max_lines"
    check_hygiene "$skill_dir" "$skill_name"
    check_links "$skill_dir" "$skill_name"
    check_orphans "$skill_dir" "$skill_name"
    check_fences "$skill_dir" "$skill_name"
    check_leaks "$skill_dir" "$skill_name"

    if [[ "$TOTAL_ERRORS" -eq "$before_errors" ]]; then
        print_success "${skill_name}: OK"
    else
        local delta=$((TOTAL_ERRORS - before_errors))
        print_error "${skill_name}: ${delta} issue(s) found"
    fi
}

check_readme_catalog() {
    local skills_dir="${1%/}"
    local repo_root
    repo_root="$(dirname "$skills_dir")"
    local readme_file="${repo_root}/README.md"

    [[ ! -f "$readme_file" ]] && return 0

    local before_errors="$TOTAL_ERRORS"
    local disk_skills=()
    local readme_skills=()

    local had_nullglob=0
    shopt -q nullglob && had_nullglob=1
    shopt -s nullglob

    local entry
    for entry in "$skills_dir"/*; do
        if [[ -d "$entry" ]]; then
            disk_skills+=("$(basename "$entry")")
        fi
    done

    if [[ $had_nullglob -eq 0 ]]; then
        shopt -u nullglob
    fi

    local sk
    while IFS= read -r sk; do
        [[ -z "$sk" ]] && continue
        if [[ ${#readme_skills[@]} -gt 0 ]] && array_has_item "$sk" "${readme_skills[@]}"; then
            report_issue "$sk" "README" "Duplicate entry '${sk}' in README.md Available Skills table"
        else
            readme_skills+=("$sk")
        fi
    done < <(awk '
        /^## Available Skills[[:space:]]*$/ { in_section = 1; next }
        in_section == 1 && /^## / { exit }
        in_section == 1 && /^\|[[:space:]]*`/ {
            line = $0
            sub(/^\|[[:space:]]*`/, "", line)
            sub(/`[[:space:]]*\|.*$/, "", line)
            if (line ~ /^[a-z0-9]+(-[a-z0-9]+)*$/) {
                print line
            }
        }
    ' "$readme_file")

    if [[ ${#readme_skills[@]} -eq 0 ]]; then
        report_issue "readme" "README" "No skills found under '## Available Skills' in README.md"
    else
        if [[ ${#disk_skills[@]} -gt 0 ]]; then
            for sk in "${disk_skills[@]}"; do
                if ! array_has_item "$sk" "${readme_skills[@]}"; then
                    report_issue "$sk" "README" "Skill '${sk}' is missing from README.md Available Skills table"
                fi
            done
        fi

        for sk in "${readme_skills[@]}"; do
            if [[ ${#disk_skills[@]} -eq 0 ]] || ! array_has_item "$sk" "${disk_skills[@]}"; then
                report_issue "$sk" "README" "README.md lists '${sk}' under Available Skills, but skills/${sk}/ does not exist"
            fi
        done
    fi

    echo ""
    if [[ "$TOTAL_ERRORS" -eq "$before_errors" ]]; then
        print_success "readme: catalog in sync"
    else
        print_error "readme: catalog out of sync"
    fi
}

main() {
    local target_skill=""
    local skills_dir="${DEFAULT_REPO_ROOT}/skills"
    local max_lines=500
    local skip_shared="false"
    local skip_readme="false"

    while [[ $# -gt 0 ]]; do
        case "$1" in
            --skill)
                if [[ -z "${2:-}" || "${2:-}" == -* ]]; then
                    print_error "Option --skill requires a skill name"
                    exit 1
                fi
                target_skill="$2"
                shift 2
                ;;
            --skills-dir)
                if [[ -z "${2:-}" || "${2:-}" == -* ]]; then
                    print_error "Option --skills-dir requires a directory path"
                    exit 1
                fi
                skills_dir="$2"
                shift 2
                ;;
            --max-lines)
                if [[ -z "${2:-}" || ! "${2:-}" =~ ^[0-9]+$ ]]; then
                    print_error "Option --max-lines requires a positive integer"
                    exit 1
                fi
                max_lines="$2"
                shift 2
                ;;
            --skip-shared-check)
                skip_shared="true"
                shift
                ;;
            --skip-readme-check)
                skip_readme="true"
                shift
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

    if [[ ! -d "$skills_dir" ]]; then
        print_error "Skills directory not found: $skills_dir"
        exit 1
    fi

    echo ""
    print_header "Skill Validation"
    echo ""

    if [[ -n "$target_skill" ]]; then
        local single_dir="${skills_dir%/}/${target_skill}"
        if [[ ! -d "$single_dir" ]]; then
            print_error "Skill not found: $single_dir"
            exit 1
        fi
        validate_single_skill "$single_dir" "$max_lines"
    else
        local had_nullglob=0
        shopt -q nullglob && had_nullglob=1
        shopt -s nullglob

        local skill_entry
        for skill_entry in "${skills_dir%/}"/*; do
            if [[ -d "$skill_entry" ]]; then
                validate_single_skill "$skill_entry" "$max_lines"
            elif [[ "$(basename "$skill_entry")" == ".DS_Store" ]]; then
                report_issue "skills" "HYGIENE" "Forbidden OS metadata file: skills/.DS_Store"
            fi
        done

        if [[ $had_nullglob -eq 0 ]]; then
            shopt -u nullglob
        fi
    fi

    if [[ "$skip_shared" != "true" && -f "${VAL_SCRIPT_DIR}/sync-shared.sh" ]]; then
        echo ""
        if ! bash "${VAL_SCRIPT_DIR}/sync-shared.sh" --check --root "$(dirname "$skills_dir")" >/dev/null 2>&1; then
            report_issue "shared" "SYNC" "Shared standards are out of sync. Run ./scripts/sync-shared.sh"
            print_error "shared: out of sync"
        else
            print_success "shared: in sync"
        fi
    fi

    if [[ -z "$target_skill" && "$skip_readme" != "true" ]]; then
        check_readme_catalog "$skills_dir"
    fi

    echo ""
    if [[ "$TOTAL_ERRORS" -eq 0 ]]; then
        print_success "Validation passed: ${SKILLS_CHECKED} skill(s) checked, 0 issue(s)."
        exit 0
    else
        print_error "Validation failed: ${SKILLS_CHECKED} skill(s) checked, ${TOTAL_ERRORS} issue(s) found."
        exit 1
    fi
}

main "$@"
