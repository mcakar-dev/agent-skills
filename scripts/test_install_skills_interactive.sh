#!/usr/bin/env bash
# shellcheck source-path=SCRIPTDIR
set -uo pipefail

TEST_SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly TEST_SCRIPT_DIR
readonly SCRIPT_UNDER_TEST="${TEST_SCRIPT_DIR}/install-skills.sh"
TEST_REPO_ROOT="$(dirname "$TEST_SCRIPT_DIR")"
readonly TEST_REPO_ROOT

TEST_ROOT="$(mktemp -d)"
readonly TEST_ROOT
trap 'rm -rf "$TEST_ROOT"' EXIT

PASS_COUNT=0
FAIL_COUNT=0

new_isolated_home() {
    mktemp -d "${TEST_ROOT}/home.XXXXXX"
}

pass_test() {
    echo "✅ PASS: $1"
    PASS_COUNT=$((PASS_COUNT + 1))
}

fail_test() {
    echo "❌ FAIL: $1"
    if [[ -n "${2:-}" ]]; then
        echo "   $2"
    fi
    FAIL_COUNT=$((FAIL_COUNT + 1))
}

assert_output_contains() {
    local description="$1"
    local expected_substring="$2"
    local input="${3:-}"
    shift 3 2>/dev/null || shift 2
    local test_home
    test_home="$(new_isolated_home)"
    local output
    if [[ -n "$input" ]]; then
        output=$(echo "$input" | HOME="$test_home" NO_COLOR=1 "$@" 2>&1) || true
    else
        output=$(HOME="$test_home" NO_COLOR=1 "$@" 2>&1) || true
    fi
    if [[ "$output" == *"$expected_substring"* ]]; then
        pass_test "$description"
    else
        fail_test "$description" "Expected to contain: '${expected_substring}' | Actual: '${output:0:300}'"
    fi
}

assert_output_not_contains() {
    local description="$1"
    local unexpected_substring="$2"
    local input="${3:-}"
    shift 3 2>/dev/null || shift 2
    local test_home
    test_home="$(new_isolated_home)"
    local output
    if [[ -n "$input" ]]; then
        output=$(echo "$input" | HOME="$test_home" NO_COLOR=1 "$@" 2>&1) || true
    else
        output=$(HOME="$test_home" NO_COLOR=1 "$@" 2>&1) || true
    fi
    if [[ "$output" != *"$unexpected_substring"* ]]; then
        pass_test "$description"
    else
        fail_test "$description" "Did not expect to contain: '${unexpected_substring}'"
    fi
}

assert_exit_code() {
    local description="$1"
    local expected_code="$2"
    shift 2
    local test_home
    test_home="$(new_isolated_home)"
    local actual_code
    HOME="$test_home" NO_COLOR=1 "$@" >/dev/null 2>&1
    actual_code=$?
    if [[ "$actual_code" -eq "$expected_code" ]]; then
        pass_test "$description"
    else
        fail_test "$description" "Expected exit code: ${expected_code}, Actual: ${actual_code}"
    fi
}

# ==============================================================================
# Interactive Mode Tests
# ==============================================================================

echo "━━━ Interactive Mode Tests ━━━"
echo ""

assert_output_contains \
    "given_no_args_when_run_then_launches_interactive_mode" \
    "Choose an action" \
    "4" \
    bash "$SCRIPT_UNDER_TEST"

assert_output_contains \
    "given_interactive_flag_when_piped_input_selects_action_4_then_lists_skills" \
    "Available skills:" \
    "4" \
    bash "$SCRIPT_UNDER_TEST" --interactive

assert_output_contains \
    "given_interactive_flag_when_invalid_action_then_re_prompts" \
    "Invalid choice" \
    $'99\n4' \
    bash "$SCRIPT_UNDER_TEST" --interactive

assert_output_contains \
    "given_interactive_install_when_user_selects_back_at_ide_then_returns_to_action" \
    "Choose target IDE" \
    $'1\nb\n4' \
    bash "$SCRIPT_UNDER_TEST" --interactive

# Interactive regression: invalid skill selection must NOT install all skills
test_home_invalid_sel="$(new_isolated_home)"
invalid_sel_output="$(printf '1\n1\nn\n999\nb\nb\n4\n' | HOME="$test_home_invalid_sel" NO_COLOR=1 bash "$SCRIPT_UNDER_TEST" --interactive 2>&1 || true)"
if [[ "$invalid_sel_output" == *"No valid skills selected"* && ! -d "${test_home_invalid_sel}/.gemini/config/skills" ]]; then
    pass_test "given_interactive_invalid_skill_choice_when_submitted_then_reprompts_and_does_not_install_all"
else
    fail_test "given_interactive_invalid_skill_choice_when_submitted_then_reprompts_and_does_not_install_all" "Output: ${invalid_sel_output:0:300}"
fi

# Interactive regression: '*' must NOT glob-expand and must not crash
test_home_glob="$(new_isolated_home)"
glob_output="$(printf '1\n1\nn\n*\nb\nb\n4\n' | HOME="$test_home_glob" NO_COLOR=1 bash "$SCRIPT_UNDER_TEST" --interactive 2>&1 || true)"
if [[ "$glob_output" == *"Skipping invalid selection: *"* && ! -d "${test_home_glob}/.gemini/config/skills" ]]; then
    pass_test "given_interactive_wildcard_in_skill_selection_then_no_glob_expansion"
else
    fail_test "given_interactive_wildcard_in_skill_selection_then_no_glob_expansion" "Output: ${glob_output:0:300}"
fi

# Interactive regression: 'b' from options returns to skill selection, not action menu
test_home_back_step="$(new_isolated_home)"
back_step_output="$(printf '1\n1\ny\nb\nb\nb\n4\n' | HOME="$test_home_back_step" NO_COLOR=1 bash "$SCRIPT_UNDER_TEST" --interactive 2>&1 || true)"
if [[ "$back_step_output" == *"Installation options"* && "$back_step_output" == *"Available skills:"* ]]; then
    pass_test "given_interactive_back_from_options_when_pressed_then_navigates_cleanly"
else
    fail_test "given_interactive_back_from_options_when_pressed_then_navigates_cleanly" "Output: ${back_step_output:0:300}"
fi

# ==============================================================================
# CLI Help & List Tests
# ==============================================================================

echo ""
echo "━━━ CLI Help & List Tests ━━━"
echo ""

assert_output_contains \
    "given_help_flag_when_run_then_mentions_interactive" \
    "--interactive" \
    "" \
    bash "$SCRIPT_UNDER_TEST" --help

assert_output_contains \
    "given_help_flag_when_run_then_shows_supported_ides" \
    "antigravity" \
    "" \
    bash "$SCRIPT_UNDER_TEST" --help

assert_output_contains \
    "given_help_flag_when_run_then_documents_scope_and_status" \
    "--scope" \
    "" \
    bash "$SCRIPT_UNDER_TEST" --help

assert_output_contains \
    "given_list_flag_when_run_then_shows_available_skills" \
    "Available skills:" \
    "" \
    bash "$SCRIPT_UNDER_TEST" --list

# ==============================================================================
# CLI Dry-Run Tests
# ==============================================================================

echo ""
echo "━━━ CLI Dry-Run Tests ━━━"
echo ""

assert_output_contains \
    "given_ide_flag_with_dry_run_when_run_then_shows_dry_run_warning" \
    "DRY RUN" \
    "" \
    bash "$SCRIPT_UNDER_TEST" --ide agents --dry-run

assert_output_contains \
    "given_ide_install_with_dry_run_when_run_then_shows_would_install" \
    "Would install" \
    "" \
    bash "$SCRIPT_UNDER_TEST" --ide agents --dry-run

assert_output_contains \
    "given_antigravity_ide_flag_with_dry_run_when_run_then_targets_gemini_config_skills" \
    ".gemini/config/skills" \
    "" \
    bash "$SCRIPT_UNDER_TEST" --ide antigravity --dry-run

assert_output_contains \
    "given_antigravity_ide_alias_flag_with_dry_run_when_run_then_targets_gemini_config_skills" \
    ".gemini/config/skills" \
    "" \
    bash "$SCRIPT_UNDER_TEST" --ide antigravity-ide --dry-run

assert_output_contains \
    "given_full_install_with_dry_run_when_run_then_shows_dry_run" \
    "DRY RUN" \
    "" \
    bash "$SCRIPT_UNDER_TEST" --full-install --dry-run

assert_output_contains \
    "given_full_install_with_dry_run_when_run_then_includes_gemini_config_skills" \
    ".gemini/config/skills" \
    "" \
    bash "$SCRIPT_UNDER_TEST" --full-install --dry-run

assert_output_contains \
    "given_remove_with_dry_run_when_run_then_shows_removing" \
    "Removing skills from agents" \
    "" \
    bash "$SCRIPT_UNDER_TEST" --remove --ide agents --dry-run

# ==============================================================================
# Error Path & CLI Validation Tests
# ==============================================================================

echo ""
echo "━━━ Error Path & CLI Validation Tests ━━━"
echo ""

assert_output_contains \
    "given_unknown_option_when_run_then_shows_error" \
    "Unknown option" \
    "" \
    bash "$SCRIPT_UNDER_TEST" --bogus

assert_exit_code \
    "given_unknown_option_when_run_then_exits_non_zero" \
    1 \
    bash "$SCRIPT_UNDER_TEST" --bogus

assert_output_contains \
    "given_remove_without_ide_when_run_then_shows_error" \
    "Missing required option: --ide" \
    "" \
    bash "$SCRIPT_UNDER_TEST" --remove

assert_exit_code \
    "given_remove_without_ide_when_run_then_exits_non_zero" \
    1 \
    bash "$SCRIPT_UNDER_TEST" --remove

assert_output_contains \
    "given_ide_without_argument_when_run_then_shows_error" \
    "Option --ide requires an argument" \
    "" \
    bash "$SCRIPT_UNDER_TEST" --ide

assert_exit_code \
    "given_ide_followed_by_flag_when_run_then_exits_non_zero" \
    1 \
    bash "$SCRIPT_UNDER_TEST" --ide --force

assert_exit_code \
    "given_conflicting_actions_remove_and_full_install_when_run_then_exits_non_zero" \
    1 \
    bash "$SCRIPT_UNDER_TEST" --remove --full-install

assert_exit_code \
    "given_invalid_scope_when_run_then_exits_non_zero" \
    1 \
    bash "$SCRIPT_UNDER_TEST" --ide cursor --scope bogus

assert_exit_code \
    "given_interactive_combined_with_ide_when_run_then_exits_non_zero" \
    1 \
    bash "$SCRIPT_UNDER_TEST" --interactive --ide cursor

assert_output_contains \
    "given_invalid_ide_when_run_then_shows_unsupported_error" \
    "Unsupported IDE" \
    "" \
    bash "$SCRIPT_UNDER_TEST" --ide nonexistent-ide --dry-run

assert_exit_code \
    "given_invalid_ide_when_run_then_exits_non_zero" \
    1 \
    bash "$SCRIPT_UNDER_TEST" --ide nonexistent-ide --dry-run

assert_output_contains \
    "given_invalid_skill_when_run_then_shows_not_found_warning" \
    "not found, skipping" \
    "" \
    bash "$SCRIPT_UNDER_TEST" --ide agents --skills nonexistent-skill,bash-script-generator --dry-run

# ==============================================================================
# Force & Link Dry-Run Tests
# ==============================================================================

echo ""
echo "━━━ Force & Link Dry-Run Tests ━━━"
echo ""

assert_output_contains \
    "given_link_flag_with_dry_run_when_run_then_shows_symlink_mode" \
    "symbolic links" \
    "" \
    bash "$SCRIPT_UNDER_TEST" --ide agents --link --dry-run

assert_output_contains \
    "given_full_install_link_dry_run_when_run_then_shows_symlink_mode" \
    "symbolic links" \
    "" \
    bash "$SCRIPT_UNDER_TEST" --full-install --link --dry-run

# ==============================================================================
# Real Filesystem Install, Symlink, Remove & Manifest Tests
# ==============================================================================

echo ""
echo "━━━ Real Filesystem Tests ━━━"
echo ""

# 1. Real copy install + manifest + incremental skip + --force replace
home_copy="$(new_isolated_home)"
copy_out="$(HOME="$home_copy" NO_COLOR=1 bash "$SCRIPT_UNDER_TEST" --ide antigravity --skills commit-message-generator,story-splitter 2>&1)"
target_copy="${home_copy}/.gemini/config/skills"
if [[ -f "${target_copy}/commit-message-generator/SKILL.md" \
   && -f "${target_copy}/story-splitter/SKILL.md" \
   && -f "${target_copy}/.agent-skills-manifest" \
   && "$copy_out" == *"Installed: commit-message-generator"* ]]; then
    pass_test "given_copy_install_when_run_then_copies_skills_and_writes_manifest"
else
    fail_test "given_copy_install_when_run_then_copies_skills_and_writes_manifest" "Output: ${copy_out:0:300}"
fi

# Verify incremental skip and --force replace
skip_out="$(HOME="$home_copy" NO_COLOR=1 bash "$SCRIPT_UNDER_TEST" --ide antigravity --skills commit-message-generator 2>&1)"
force_out="$(HOME="$home_copy" NO_COLOR=1 bash "$SCRIPT_UNDER_TEST" --ide antigravity --skills commit-message-generator --force 2>&1)"
if [[ "$skip_out" == *"Already installed, skipping: commit-message-generator"* \
   && "$force_out" == *"Replaced: commit-message-generator"* ]]; then
    pass_test "given_existing_skill_when_reinstalled_then_skips_without_force_and_replaces_with_force"
else
    fail_test "given_existing_skill_when_reinstalled_then_skips_without_force_and_replaces_with_force"
fi

# Verify copy_or_link_skill strips .DS_Store files on copy
ds_src="${TEST_ROOT}/ds_src"
ds_dst="${TEST_ROOT}/ds_dst"
mkdir -p "${ds_src}/sub"
touch "${ds_src}/SKILL.md" "${ds_src}/.DS_Store" "${ds_src}/sub/.DS_Store"
(
    # shellcheck source=lib/common.sh
    source "${TEST_SCRIPT_DIR}/lib/common.sh"
    # shellcheck source=lib/config.sh
    source "${TEST_SCRIPT_DIR}/lib/config.sh"
    # shellcheck source=lib/validation.sh
    source "${TEST_SCRIPT_DIR}/lib/validation.sh"
    # shellcheck source=lib/operations.sh
    source "${TEST_SCRIPT_DIR}/lib/operations.sh"
    copy_or_link_skill "$ds_src" "$ds_dst" "false"
)
if [[ -f "${ds_dst}/SKILL.md" && ! -e "${ds_dst}/.DS_Store" && ! -e "${ds_dst}/sub/.DS_Store" ]]; then
    pass_test "given_source_with_ds_store_when_copied_then_excludes_ds_store"
else
    fail_test "given_source_with_ds_store_when_copied_then_excludes_ds_store"
fi

# 2. Real symlink install + CRITICAL regression: --remove must NOT touch source repo files
home_link="$(new_isolated_home)"
HOME="$home_link" NO_COLOR=1 bash "$SCRIPT_UNDER_TEST" --ide cursor --skills commit-message-generator --link >/dev/null 2>&1
cursor_link="${home_link}/.cursor/skills/commit-message-generator"
if [[ -L "$cursor_link" && "$(readlink "$cursor_link")" == "${TEST_REPO_ROOT}/skills/commit-message-generator" ]]; then
    pass_test "given_link_flag_when_installed_then_creates_valid_symlink"
else
    fail_test "given_link_flag_when_installed_then_creates_valid_symlink"
fi

HOME="$home_link" NO_COLOR=1 bash "$SCRIPT_UNDER_TEST" --remove --ide cursor >/dev/null 2>&1
if [[ ! -L "$cursor_link" && ! -e "$cursor_link" && -f "${TEST_REPO_ROOT}/skills/commit-message-generator/SKILL.md" ]]; then
    pass_test "given_symlinked_skill_when_removed_then_unlinks_without_touching_repo_source"
else
    fail_test "given_symlinked_skill_when_removed_then_unlinks_without_touching_repo_source"
fi

# 3. CRITICAL regression: --remove cleans up broken symlinks
home_broken="$(new_isolated_home)"
broken_target="${home_broken}/.cursor/skills"
mkdir -p "$broken_target"
ln -s "/nonexistent/path/commit-message-generator" "${broken_target}/commit-message-generator"
printf 'commit-message-generator\n' > "${broken_target}/.agent-skills-manifest"
HOME="$home_broken" NO_COLOR=1 bash "$SCRIPT_UNDER_TEST" --remove --ide cursor >/dev/null 2>&1
if [[ ! -L "${broken_target}/commit-message-generator" && ! -f "${broken_target}/.agent-skills-manifest" ]]; then
    pass_test "given_broken_symlink_when_removed_then_removes_dangling_link_and_manifest"
else
    fail_test "given_broken_symlink_when_removed_then_removes_dangling_link_and_manifest"
fi

# 4. CRITICAL regression: --remove preserves third-party skills
home_third_party="$(new_isolated_home)"
tp_target="${home_third_party}/.claude/skills"
mkdir -p "${tp_target}/custom-third-party"
echo "# Custom Skill" > "${tp_target}/custom-third-party/SKILL.md"
HOME="$home_third_party" NO_COLOR=1 bash "$SCRIPT_UNDER_TEST" --ide claude --skills commit-message-generator,story-splitter >/dev/null 2>&1
HOME="$home_third_party" NO_COLOR=1 bash "$SCRIPT_UNDER_TEST" --remove --ide claude >/dev/null 2>&1
if [[ -f "${tp_target}/custom-third-party/SKILL.md" \
   && ! -e "${tp_target}/commit-message-generator" \
   && ! -e "${tp_target}/story-splitter" ]]; then
    pass_test "given_third_party_skill_when_remove_all_then_preserves_third_party_skill"
else
    fail_test "given_third_party_skill_when_remove_all_then_preserves_third_party_skill"
fi

# 5. --remove --skills removes only requested managed skill and updates manifest
home_partial_rm="$(new_isolated_home)"
partial_target="${home_partial_rm}/.cursor/skills"
HOME="$home_partial_rm" NO_COLOR=1 bash "$SCRIPT_UNDER_TEST" --ide cursor --skills commit-message-generator,story-splitter >/dev/null 2>&1
HOME="$home_partial_rm" NO_COLOR=1 bash "$SCRIPT_UNDER_TEST" --remove --ide cursor --skills commit-message-generator >/dev/null 2>&1
if [[ ! -e "${partial_target}/commit-message-generator" \
   && -f "${partial_target}/story-splitter/SKILL.md" \
   && "$(cat "${partial_target}/.agent-skills-manifest")" == "story-splitter" ]]; then
    pass_test "given_remove_with_skills_flag_then_removes_only_specified_skill_and_updates_manifest"
else
    fail_test "given_remove_with_skills_flag_then_removes_only_specified_skill_and_updates_manifest"
fi

# 6. Legacy pre-manifest --remove falls back safely without deleting third-party skills
home_legacy="$(new_isolated_home)"
legacy_target="${home_legacy}/.cursor/skills"
mkdir -p "${legacy_target}/commit-message-generator" "${legacy_target}/third-party-tool"
echo "legacy" > "${legacy_target}/commit-message-generator/SKILL.md"
echo "keep" > "${legacy_target}/third-party-tool/SKILL.md"
legacy_out="$(HOME="$home_legacy" NO_COLOR=1 bash "$SCRIPT_UNDER_TEST" --remove --ide cursor 2>&1 || true)"
if [[ ! -e "${legacy_target}/commit-message-generator" && -f "${legacy_target}/third-party-tool/SKILL.md" ]]; then
    pass_test "given_pre_manifest_install_when_removed_then_removes_repo_skills_and_keeps_third_party"
else
    fail_test "given_pre_manifest_install_when_removed_then_removes_repo_skills_and_keeps_third_party" "Output: ${legacy_out}"
fi

# 7. --scope project installs into workspace paths and deduplicates --full-install
project_dir="${TEST_ROOT}/sample_project"
mkdir -p "$project_dir"
home_proj="$(new_isolated_home)"
proj_out="$(cd "$project_dir" && HOME="$home_proj" NO_COLOR=1 bash "$SCRIPT_UNDER_TEST" --full-install --scope project --skills commit-message-generator 2>&1)"
if [[ -f "${project_dir}/.agents/skills/commit-message-generator/SKILL.md" \
   && -f "${project_dir}/.claude/skills/commit-message-generator/SKILL.md" \
   && -f "${project_dir}/.github/skills/commit-message-generator/SKILL.md" \
   && "$proj_out" == *"Skipping agents (shares target directory:"* ]]; then
    pass_test "given_project_scope_full_install_then_installs_project_dirs_and_deduplicates_shared_paths"
else
    fail_test "given_project_scope_full_install_then_installs_project_dirs_and_deduplicates_shared_paths" "Output: ${proj_out:0:300}"
fi

# 8. --status detects up-to-date, outdated, symlink, and not installed
home_status="$(new_isolated_home)"
HOME="$home_status" NO_COLOR=1 bash "$SCRIPT_UNDER_TEST" --ide cursor --skills commit-message-generator >/dev/null 2>&1
HOME="$home_status" NO_COLOR=1 bash "$SCRIPT_UNDER_TEST" --ide cursor --skills story-splitter --link >/dev/null 2>&1
status_clean="$(HOME="$home_status" NO_COLOR=1 bash "$SCRIPT_UNDER_TEST" --status --ide cursor 2>&1)"
echo "# local drift" >> "${home_status}/.cursor/skills/commit-message-generator/SKILL.md"
status_drift="$(HOME="$home_status" NO_COLOR=1 bash "$SCRIPT_UNDER_TEST" --status --ide cursor 2>&1)"
status_summary="$(HOME="$home_status" NO_COLOR=1 bash "$SCRIPT_UNDER_TEST" --status 2>&1)"
if [[ "$status_clean" == *"commit-message-generator"*"up-to-date"* \
   && "$status_clean" == *"story-splitter"*"symlink"* \
   && "$status_clean" == *"java-code-reviewer"*"not installed"* \
   && "$status_drift" == *"commit-message-generator"*"outdated"* \
   && "$status_summary" == *"cursor"* ]]; then
    pass_test "given_mixed_install_states_when_status_run_then_reports_accurate_states"
else
    fail_test "given_mixed_install_states_when_status_run_then_reports_accurate_states"
fi

# ==============================================================================
# Results
# ==============================================================================

echo ""
echo "━━━ Results: ${PASS_COUNT} passed, ${FAIL_COUNT} failed ━━━"
[[ "$FAIL_COUNT" -eq 0 ]] || exit 1
