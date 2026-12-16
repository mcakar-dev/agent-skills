#!/usr/bin/env bash
set -uo pipefail

TEST_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly TEST_DIR
SYNC_SCRIPT="${TEST_DIR}/sync-shared.sh"
readonly SYNC_SCRIPT
VALIDATE_SCRIPT="${TEST_DIR}/validate-skills.sh"
readonly VALIDATE_SCRIPT
INSTALL_SCRIPT="${TEST_DIR}/install-skills.sh"
readonly INSTALL_SCRIPT
REPO_ROOT_DIR="$(dirname "$TEST_DIR")"
readonly REPO_ROOT_DIR
SCAFFOLD_SCRIPT="${REPO_ROOT_DIR}/skills/skill-creator/scripts/scaffold.sh"
readonly SCAFFOLD_SCRIPT

TEST_ROOT="$(mktemp -d)"
readonly TEST_ROOT
trap 'rm -rf "$TEST_ROOT"' EXIT

PASS_COUNT=0
FAIL_COUNT=0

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

assert_passes() {
    local desc="$1"
    shift
    local out
    if out=$(NO_COLOR=1 "$@" 2>&1); then
        pass_test "$desc"
    else
        fail_test "$desc" "Unexpected failure: ${out:0:300}"
    fi
}

assert_fails_with() {
    local desc="$1"
    local expected="$2"
    shift 2
    local out
    local rc=0
    out=$(NO_COLOR=1 "$@" 2>&1) || rc=$?
    if [[ "$rc" -ne 0 && "$out" == *"$expected"* ]]; then
        pass_test "$desc"
    else
        fail_test "$desc" "Expected exit!=0 and '${expected}', got rc=${rc}, out='${out:0:300}'"
    fi
}

create_valid_skill() {
    local root="$1"
    local name="$2"
    mkdir -p "${root}/${name}"
    cat > "${root}/${name}/SKILL.md" << EOF
---
name: ${name}
description: Validates sample behavior. Use when testing skill validation.
---

# Sample Skill

Minimal valid skill body.
EOF
}

# ==============================================================================
# sync-shared.sh Tests
# ==============================================================================

echo "━━━ sync-shared.sh Tests ━━━"
echo ""

assert_passes \
    "given_repo_shared_files_when_check_run_then_passes" \
    bash "$SYNC_SCRIPT" --check

sync_root="${TEST_ROOT}/sync_repo"
mkdir -p "${sync_root}/shared" "${sync_root}/skills/sample-skill"
cat > "${sync_root}/shared/sample-std.md" << 'EOF'
# Sample Standard

Rule one.
EOF
cat > "${sync_root}/shared/manifest.conf" << 'EOF'
sample-std.md|sample-skill|references/SHARED_SAMPLE.md
EOF

assert_passes \
    "given_isolated_shared_root_when_sync_run_then_succeeds" \
    bash "$SYNC_SCRIPT" --sync --root "$sync_root"

synced_file="${sync_root}/skills/sample-skill/references/SHARED_SAMPLE.md"
if [[ -f "$synced_file" ]] && grep -q "AUTO-GENERATED FROM shared/sample-std.md" "$synced_file"; then
    pass_test "given_synced_file_when_inspected_then_contains_auto_generated_header"
else
    fail_test "given_synced_file_when_inspected_then_contains_auto_generated_header"
fi

assert_passes \
    "given_in_sync_isolated_root_when_check_run_then_passes" \
    bash "$SYNC_SCRIPT" --check --root "$sync_root"

echo "manual edit" >> "$synced_file"
assert_fails_with \
    "given_drifted_target_file_when_check_run_then_exits_non_zero" \
    "Out of sync" \
    bash "$SYNC_SCRIPT" --check --root "$sync_root"

assert_passes \
    "given_drifted_target_file_when_resynced_then_restores_parity" \
    bash "$SYNC_SCRIPT" --sync --root "$sync_root"

assert_passes \
    "given_resynced_target_file_when_check_run_then_passes" \
    bash "$SYNC_SCRIPT" --check --root "$sync_root"

# Installer integration: copy install includes synced shared references
inst_home="$(mktemp -d "${TEST_ROOT}/inst_home.XXXXXX")"
HOME="$inst_home" NO_COLOR=1 bash "$INSTALL_SCRIPT" --ide cursor --skills java-code-reviewer >/dev/null 2>&1
if [[ -f "${inst_home}/.cursor/skills/java-code-reviewer/references/SHARED_JAVA_TESTING.md" \
   && -f "${inst_home}/.cursor/skills/java-code-reviewer/references/SHARED_JAVA_CODING.md" ]]; then
    pass_test "given_copy_install_when_skill_has_shared_standards_then_installs_shared_references"
else
    fail_test "given_copy_install_when_skill_has_shared_standards_then_installs_shared_references"
fi

HOME="$inst_home" NO_COLOR=1 bash "$INSTALL_SCRIPT" --ide cursor --skills react-code-generator >/dev/null 2>&1
if [[ -f "${inst_home}/.cursor/skills/react-code-generator/references/SHARED_REACT_CODING.md" \
   && -f "${inst_home}/.cursor/skills/react-code-generator/references/SHARED_REACT_TESTING.md" ]]; then
    pass_test "given_copy_install_when_react_skill_has_shared_standards_then_installs_shared_references"
else
    fail_test "given_copy_install_when_react_skill_has_shared_standards_then_installs_shared_references"
fi

# ==============================================================================
# validate-skills.sh Tests
# ==============================================================================

echo ""
echo "━━━ validate-skills.sh Tests ━━━"
echo ""

# 1. Valid minimal skill
fx_minimal="${TEST_ROOT}/fx_minimal"
create_valid_skill "$fx_minimal" "valid-minimal"
assert_passes \
    "given_valid_minimal_skill_when_validated_then_passes" \
    bash "$VALIDATE_SCRIPT" --skills-dir "$fx_minimal" --skip-shared-check

# 2. Valid full skill with multi-line description, nested 4-backtick fence, transitive link
fx_full="${TEST_ROOT}/fx_full"
mkdir -p "${fx_full}/valid-full/references" "${fx_full}/valid-full/assets" "${fx_full}/valid-full/scripts"
cat > "${fx_full}/valid-full/SKILL.md" << 'EOF'
---
name: valid-full
description: >-
  Full sample skill with multi-line description. Use when testing complex valid
  skills with references, assets, and scripts.
---

# Valid Full Skill

See [REFERENCE.md](references/REFERENCE.md) and [template.md](assets/template.md).

Run helper:
```bash
bash scripts/helper.sh
```

````markdown
Nested example:
```java
class Demo {}
```
````
EOF
cat > "${fx_full}/valid-full/references/REFERENCE.md" << 'EOF'
# Reference

See [DEEP.md](DEEP.md) for details.
EOF
echo "# Deep" > "${fx_full}/valid-full/references/DEEP.md"
echo "# Template" > "${fx_full}/valid-full/assets/template.md"
echo "#!/usr/bin/env bash" > "${fx_full}/valid-full/scripts/helper.sh"
assert_passes \
    "given_valid_full_skill_with_transitive_refs_and_4backtick_fence_then_passes" \
    bash "$VALIDATE_SCRIPT" --skills-dir "$fx_full" --skip-shared-check

# 3. Frontmatter errors
fx_fm_mismatch="${TEST_ROOT}/fx_fm_mismatch"
mkdir -p "${fx_fm_mismatch}/bad-dir"
cat > "${fx_fm_mismatch}/bad-dir/SKILL.md" << 'EOF'
---
name: wrong-name
description: Mismatched name. Use when testing.
---
EOF
assert_fails_with \
    "given_mismatched_frontmatter_name_when_validated_then_fails" \
    "[FRONTMATTER]" \
    bash "$VALIDATE_SCRIPT" --skills-dir "$fx_fm_mismatch" --skip-shared-check

fx_fm_reserved="${TEST_ROOT}/fx_fm_reserved"
create_valid_skill "$fx_fm_reserved" "claude-helper"
assert_fails_with \
    "given_reserved_word_in_name_when_validated_then_fails" \
    "[FRONTMATTER]" \
    bash "$VALIDATE_SCRIPT" --skills-dir "$fx_fm_reserved" --skip-shared-check

fx_fm_nodesc="${TEST_ROOT}/fx_fm_nodesc"
mkdir -p "${fx_fm_nodesc}/no-desc"
cat > "${fx_fm_nodesc}/no-desc/SKILL.md" << 'EOF'
---
name: no-desc
---
EOF
assert_fails_with \
    "given_missing_description_when_validated_then_fails" \
    "[FRONTMATTER]" \
    bash "$VALIDATE_SCRIPT" --skills-dir "$fx_fm_nodesc" --skip-shared-check

# 4. Line budget exceeded
fx_lines="${TEST_ROOT}/fx_lines"
create_valid_skill "$fx_lines" "too-long"
for i in 1 2 3 4 5 6 7 8 9 10; do
    echo "line ${i}" >> "${fx_lines}/too-long/SKILL.md"
done
assert_fails_with \
    "given_skill_exceeding_max_lines_when_validated_then_fails" \
    "[LINES]" \
    bash "$VALIDATE_SCRIPT" --skills-dir "$fx_lines" --max-lines 10 --skip-shared-check

# 5. Hygiene: empty dir, non-standard dir, .DS_Store
fx_empty="${TEST_ROOT}/fx_empty"
create_valid_skill "$fx_empty" "empty-assets"
mkdir -p "${fx_empty}/empty-assets/assets"
assert_fails_with \
    "given_empty_subdir_when_validated_then_fails_hygiene" \
    "[HYGIENE]" \
    bash "$VALIDATE_SCRIPT" --skills-dir "$fx_empty" --skip-shared-check

fx_nonstd="${TEST_ROOT}/fx_nonstd"
create_valid_skill "$fx_nonstd" "nonstd-dir"
mkdir -p "${fx_nonstd}/nonstd-dir/examples"
echo "# Example" > "${fx_nonstd}/nonstd-dir/examples/demo.md"
assert_fails_with \
    "given_nonstandard_subdir_when_validated_then_fails_hygiene" \
    "[HYGIENE]" \
    bash "$VALIDATE_SCRIPT" --skills-dir "$fx_nonstd" --skip-shared-check

fx_ds="${TEST_ROOT}/fx_ds"
create_valid_skill "$fx_ds" "has-ds"
touch "${fx_ds}/has-ds/.DS_Store"
assert_fails_with \
    "given_ds_store_file_when_validated_then_fails_hygiene" \
    "[HYGIENE]" \
    bash "$VALIDATE_SCRIPT" --skills-dir "$fx_ds" --skip-shared-check

# 6. Broken relative link
fx_link="${TEST_ROOT}/fx_link"
create_valid_skill "$fx_link" "broken-link"
mkdir -p "${fx_link}/broken-link/references"
echo "See [CHECKLIST.md](references/CHECKLIST.md)" >> "${fx_link}/broken-link/SKILL.md"
cat > "${fx_link}/broken-link/references/CHECKLIST.md" << 'EOF'
# Checklist
See [PATTERNS.md](references/PATTERNS.md).
EOF
echo "# Patterns" > "${fx_link}/broken-link/references/PATTERNS.md"
assert_fails_with \
    "given_broken_nested_relative_link_when_validated_then_fails_link" \
    "[LINK]" \
    bash "$VALIDATE_SCRIPT" --skills-dir "$fx_link" --skip-shared-check

# 7. Orphan supporting file
fx_orphan="${TEST_ROOT}/fx_orphan"
create_valid_skill "$fx_orphan" "orphan-ref"
mkdir -p "${fx_orphan}/orphan-ref/references"
echo "# Unused" > "${fx_orphan}/orphan-ref/references/UNUSED.md"
assert_fails_with \
    "given_unreferenced_reference_file_when_validated_then_fails_orphan" \
    "[ORPHAN]" \
    bash "$VALIDATE_SCRIPT" --skills-dir "$fx_orphan" --skip-shared-check

# 8. Broken nested code fence & unclosed code fence
fx_nested_fence="${TEST_ROOT}/fx_nested_fence"
create_valid_skill "$fx_nested_fence" "bad-fence"
cat >> "${fx_nested_fence}/bad-fence/SKILL.md" << 'EOF'
```markdown
```java
class Broken {}
```
```
EOF
assert_fails_with \
    "given_broken_nested_backtick_fence_when_validated_then_fails_fence" \
    "[FENCE]" \
    bash "$VALIDATE_SCRIPT" --skills-dir "$fx_nested_fence" --skip-shared-check

fx_unclosed="${TEST_ROOT}/fx_unclosed"
create_valid_skill "$fx_unclosed" "unclosed-fence"
cat >> "${fx_unclosed}/unclosed-fence/SKILL.md" << 'EOF'
```bash
echo "missing closing fence"
EOF
assert_fails_with \
    "given_unclosed_code_fence_when_validated_then_fails_fence" \
    "[FENCE]" \
    bash "$VALIDATE_SCRIPT" --skills-dir "$fx_unclosed" --skip-shared-check

# 9. Private / personal leak detection
fx_leak="${TEST_ROOT}/fx_leak"
create_valid_skill "$fx_leak" "leak-skill"
echo "Follow Rules for Agent." >> "${fx_leak}/leak-skill/SKILL.md"
assert_fails_with \
    "given_private_leak_in_skill_when_validated_then_fails_leak" \
    "[LEAK]" \
    bash "$VALIDATE_SCRIPT" --skills-dir "$fx_leak" --skip-shared-check

# 10. README.md catalog parity checks
fx_readme_repo="${TEST_ROOT}/fx_readme_repo"
create_valid_skill "${fx_readme_repo}/skills" "alpha-skill"
create_valid_skill "${fx_readme_repo}/skills" "beta-skill"
cat > "${fx_readme_repo}/README.md" << 'EOF'
# Sample Repo

## Available Skills

| Skill | Description |
|-------|-------------|
| `alpha-skill` | Alpha description |
| `beta-skill` | Beta description |

## Usage
EOF
assert_passes \
    "given_matching_readme_catalog_when_validated_then_passes" \
    bash "$VALIDATE_SCRIPT" --skills-dir "${fx_readme_repo}/skills" --skip-shared-check

cat > "${fx_readme_repo}/README.md" << 'EOF'
# Sample Repo

## Available Skills

| Skill | Description |
|-------|-------------|
| `alpha-skill` | Alpha description |
EOF
assert_fails_with \
    "given_skill_missing_from_readme_when_validated_then_fails_readme" \
    "[README]" \
    bash "$VALIDATE_SCRIPT" --skills-dir "${fx_readme_repo}/skills" --skip-shared-check

assert_passes \
    "given_missing_readme_entry_when_skip_readme_flag_set_then_passes" \
    bash "$VALIDATE_SCRIPT" --skills-dir "${fx_readme_repo}/skills" --skip-shared-check --skip-readme-check

cat > "${fx_readme_repo}/README.md" << 'EOF'
# Sample Repo

## Available Skills

| Skill | Description |
|-------|-------------|
| `alpha-skill` | Alpha description |
| `beta-skill` | Beta description |
| `ghost-skill` | Removed skill still in README |
EOF
assert_fails_with \
    "given_stale_skill_in_readme_when_validated_then_fails_readme" \
    "[README]" \
    bash "$VALIDATE_SCRIPT" --skills-dir "${fx_readme_repo}/skills" --skip-shared-check

# 11. Full live repository validation (all skills + [SYNC] + [README])
assert_passes \
    "given_full_repository_when_strict_validate_run_then_passes" \
    bash "$VALIDATE_SCRIPT"

# ==============================================================================
# skill-creator/scripts/scaffold.sh Tests
# ==============================================================================

echo ""
echo "━━━ scaffold.sh Tests ━━━"
echo ""

sc_min_out="${TEST_ROOT}/sc_min"
mkdir -p "$sc_min_out"
assert_passes \
    "given_minimal_scaffold_when_run_then_creates_skill_md_only" \
    bash "$SCAFFOLD_SCRIPT" my-min-skill --output "$sc_min_out"

if [[ -f "${sc_min_out}/my-min-skill/SKILL.md" \
   && ! -d "${sc_min_out}/my-min-skill/assets" \
   && ! -d "${sc_min_out}/my-min-skill/scripts" \
   && ! -d "${sc_min_out}/my-min-skill/references" ]]; then
    pass_test "given_minimal_scaffold_when_inspected_then_has_no_empty_subdirs"
else
    fail_test "given_minimal_scaffold_when_inspected_then_has_no_empty_subdirs"
fi

assert_passes \
    "given_minimal_scaffolded_skill_when_validated_then_passes" \
    bash "$VALIDATE_SCRIPT" --skills-dir "$sc_min_out" --skip-shared-check

sc_full_out="${TEST_ROOT}/sc_full"
mkdir -p "$sc_full_out"
assert_passes \
    "given_full_scaffold_when_run_then_creates_all_requested_dirs" \
    bash "$SCAFFOLD_SCRIPT" my-full-skill --output "$sc_full_out" --full

assert_passes \
    "given_full_scaffolded_skill_when_validated_then_passes" \
    bash "$VALIDATE_SCRIPT" --skills-dir "$sc_full_out" --skip-shared-check

assert_fails_with \
    "given_invalid_name_when_scaffolded_then_exits_non_zero" \
    "must use lowercase letters" \
    bash "$SCAFFOLD_SCRIPT" "Bad_Name" --output "$sc_min_out"

assert_fails_with \
    "given_reserved_name_when_scaffolded_then_exits_non_zero" \
    "reserved words" \
    bash "$SCAFFOLD_SCRIPT" "claude-foo" --output "$sc_min_out"

POSTMAN_VALIDATOR="${REPO_ROOT_DIR}/skills/postman-collection-generator/scripts/validate-collection.sh"
readonly POSTMAN_VALIDATOR
POSTMAN_SKELETON="${REPO_ROOT_DIR}/skills/postman-collection-generator/assets/collection-v2.1-skeleton.json"
readonly POSTMAN_SKELETON
POSTMAN_ENV_TEMPLATE="${REPO_ROOT_DIR}/skills/postman-collection-generator/assets/environment-template.json"
readonly POSTMAN_ENV_TEMPLATE

# ==============================================================================
# validate-collection.sh Tests
# ==============================================================================

echo ""
echo "━━━ validate-collection.sh Tests ━━━"
echo ""

# 1. Valid skeleton + env template passes
assert_passes \
    "given_valid_skeleton_and_env_when_validated_then_passes" \
    bash "$POSTMAN_VALIDATOR" "$POSTMAN_SKELETON" --env "$POSTMAN_ENV_TEMPLATE"

# 2. Identical split collections pass --check-shared "00 Setup"
pm_shared_ok="${TEST_ROOT}/pm_shared_ok"
mkdir -p "$pm_shared_ok"
cp "$POSTMAN_SKELETON" "${pm_shared_ok}/One.postman_collection.json"
cp "$POSTMAN_SKELETON" "${pm_shared_ok}/Two.postman_collection.json"
assert_passes \
    "given_identical_shared_setup_when_checked_then_passes" \
    bash "$POSTMAN_VALIDATOR" "$pm_shared_ok" --env "$POSTMAN_ENV_TEMPLATE" --check-shared "00 Setup"

# 3. Divergent 00 Setup triggers [DRIFT]
pm_shared_drift="${TEST_ROOT}/pm_shared_drift"
mkdir -p "$pm_shared_drift"
cp "$POSTMAN_SKELETON" "${pm_shared_drift}/One.postman_collection.json"
node -e "
const fs = require('fs');
const c = JSON.parse(fs.readFileSync(process.argv[1], 'utf8'));
c.item[0].description = 'Changed setup description';
fs.writeFileSync(process.argv[2], JSON.stringify(c, null, 2));
" "$POSTMAN_SKELETON" "${pm_shared_drift}/Two.postman_collection.json"
assert_fails_with \
    "given_divergent_setup_folder_when_checked_then_fails_drift" \
    "[DRIFT]" \
    bash "$POSTMAN_VALIDATOR" "$pm_shared_drift" --env "$POSTMAN_ENV_TEMPLATE" --check-shared "00 Setup"

# 4. setTimeout triggers strict [QUALITY] failure
pm_timeout="${TEST_ROOT}/timeout.postman_collection.json"
node -e "
const fs = require('fs');
const c = JSON.parse(fs.readFileSync(process.argv[1], 'utf8'));
c.item[1].item[0].event[0].script.exec.push('setTimeout(function () {}, 500);');
fs.writeFileSync(process.argv[2], JSON.stringify(c, null, 2));
" "$POSTMAN_SKELETON" "$pm_timeout"
assert_fails_with \
    "given_settimeout_in_script_when_validated_then_fails_quality" \
    "[QUALITY]" \
    bash "$POSTMAN_VALIDATOR" "$pm_timeout" --env "$POSTMAN_ENV_TEMPLATE"

# 5. Missing Ajv / JSON Schema triggers strict [CONTRACT] failure
pm_nocontract="${TEST_ROOT}/nocontract.postman_collection.json"
node -e "
const fs = require('fs');
const c = JSON.parse(fs.readFileSync(process.argv[1], 'utf8'));
c.item[1].item[0].event[0].script.exec = [
  'pm.test(\"Status code is 201\", function () { pm.response.to.have.status(201); });',
  'const body = pm.response.json();',
  'pm.collectionVariables.set(\"createdOrderId\", body.id);'
];
fs.writeFileSync(process.argv[2], JSON.stringify(c, null, 2));
" "$POSTMAN_SKELETON" "$pm_nocontract"
assert_fails_with \
    "given_json_parse_without_schema_when_validated_then_fails_contract" \
    "[CONTRACT]" \
    bash "$POSTMAN_VALIDATOR" "$pm_nocontract" --env "$POSTMAN_ENV_TEMPLATE"

# 6. Hardcoded JWT + non-empty secret var + missing noauth on login trigger [SECURITY]
pm_sec="${TEST_ROOT}/security.postman_collection.json"
node -e "
const fs = require('fs');
const c = JSON.parse(fs.readFileSync(process.argv[1], 'utf8'));
c.variable.find(v => v.key === 'accessToken').value = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abc123def456';
delete c.item[0].item[0].request.auth;
fs.writeFileSync(process.argv[2], JSON.stringify(c, null, 2));
" "$POSTMAN_SKELETON" "$pm_sec"
assert_fails_with \
    "given_hardcoded_jwt_and_missing_noauth_when_validated_then_fails_security" \
    "[SECURITY]" \
    bash "$POSTMAN_VALIDATOR" "$pm_sec" --env "$POSTMAN_ENV_TEMPLATE"

# 7. Undefined variable triggers [VARIABLES]
pm_undef="${TEST_ROOT}/undef.postman_collection.json"
node -e "
const fs = require('fs');
const c = JSON.parse(fs.readFileSync(process.argv[1], 'utf8'));
c.item[1].item[0].request.url.raw = '{{baseUrl}}/api/v1/orders?tenant={{missingTenant}}';
fs.writeFileSync(process.argv[2], JSON.stringify(c, null, 2));
" "$POSTMAN_SKELETON" "$pm_undef"
assert_fails_with \
    "given_undefined_variable_when_validated_then_fails_variables" \
    "[VARIABLES]" \
    bash "$POSTMAN_VALIDATOR" "$pm_undef" --env "$POSTMAN_ENV_TEMPLATE"

# 8. Deprecated postman.setNextRequest triggers [QUALITY]
pm_dep="${TEST_ROOT}/deprecated.postman_collection.json"
node -e "
const fs = require('fs');
const c = JSON.parse(fs.readFileSync(process.argv[1], 'utf8'));
c.item[1].item[0].event[0].script.exec.push('postman.setNextRequest(null);');
fs.writeFileSync(process.argv[2], JSON.stringify(c, null, 2));
" "$POSTMAN_SKELETON" "$pm_dep"
assert_fails_with \
    "given_deprecated_setnextrequest_when_validated_then_fails_quality" \
    "[QUALITY]" \
    bash "$POSTMAN_VALIDATOR" "$pm_dep" --env "$POSTMAN_ENV_TEMPLATE"

# 9. Non-secret env type for password triggers [ENV]
pm_bad_env="${TEST_ROOT}/bad.postman_environment.template.json"
node -e "
const fs = require('fs');
const e = JSON.parse(fs.readFileSync(process.argv[1], 'utf8'));
e.values.find(v => v.key === 'apiPassword').type = 'default';
fs.writeFileSync(process.argv[2], JSON.stringify(e, null, 2));
" "$POSTMAN_ENV_TEMPLATE" "$pm_bad_env"
assert_fails_with \
    "given_unmasked_secret_in_env_when_validated_then_fails_env" \
    "[ENV]" \
    bash "$POSTMAN_VALIDATOR" "$POSTMAN_SKELETON" --env "$pm_bad_env"

# 10. _exporter_id and empty folder trigger [HYGIENE]
pm_hyg="${TEST_ROOT}/hygiene.postman_collection.json"
node -e "
const fs = require('fs');
const c = JSON.parse(fs.readFileSync(process.argv[1], 'utf8'));
c.info._exporter_id = '123456';
c.item.push({ name: '02 Empty Folder', item: [] });
fs.writeFileSync(process.argv[2], JSON.stringify(c, null, 2));
" "$POSTMAN_SKELETON" "$pm_hyg"
assert_fails_with \
    "given_exporter_id_and_empty_folder_when_validated_then_fails_hygiene" \
    "[HYGIENE]" \
    bash "$POSTMAN_VALIDATOR" "$pm_hyg" --env "$POSTMAN_ENV_TEMPLATE"

# ==============================================================================
# validate-integration-doc.sh Tests
# ==============================================================================

echo ""
echo "━━━ validate-integration-doc.sh Tests ━━━"
echo ""

DOC_VALIDATOR="${REPO_ROOT_DIR}/skills/api-integration-doc-generator/scripts/validate-integration-doc.sh"
readonly DOC_VALIDATOR
DOC_ASSETS_DIR="${REPO_ROOT_DIR}/skills/api-integration-doc-generator/assets"
readonly DOC_ASSETS_DIR
DOC_TEMPLATE_ENG="${DOC_ASSETS_DIR}/template-eng.md"
readonly DOC_TEMPLATE_ENG
DOC_TEMPLATE_TR="${DOC_ASSETS_DIR}/template-tr.md"
readonly DOC_TEMPLATE_TR

# 1. Valid ENG template passes
assert_passes \
    "given_valid_eng_integration_template_when_validated_then_passes" \
    bash "$DOC_VALIDATOR" "$DOC_TEMPLATE_ENG"

# 2. Valid TR template passes
assert_passes \
    "given_valid_tr_integration_template_when_validated_then_passes" \
    bash "$DOC_VALIDATOR" "$DOC_TEMPLATE_TR"

# 3. Directory containing both templates passes
assert_passes \
    "given_assets_directory_with_templates_when_validated_then_passes" \
    bash "$DOC_VALIDATOR" "$DOC_ASSETS_DIR"

# 4. Invalid JSON (... ellipsis inside json block) fails with [JSON]
doc_bad_json="${TEST_ROOT}/doc_bad_json.md"
node -e "
const fs = require('fs');
const md = fs.readFileSync(process.argv[1], 'utf8').replace('\"scheduledAt\": \"2026-01-20T12:00:00Z\"', '\"scheduledAt\": \"2026-01-20T12:00:00Z\",\n  ...');
fs.writeFileSync(process.argv[2], md);
" "$DOC_TEMPLATE_ENG" "$doc_bad_json"
assert_fails_with \
    "given_ellipsis_in_json_block_when_validated_then_fails_json" \
    "[JSON]" \
    bash "$DOC_VALIDATOR" "$doc_bad_json"

# 5. Dash bullet fails with [CONFLUENCE] and passes with --skip-confluence-check
doc_dash="${TEST_ROOT}/doc_dash.md"
node -e "
const fs = require('fs');
const md = fs.readFileSync(process.argv[1], 'utf8').replace('* Synchronous order creation', '- Synchronous order creation');
fs.writeFileSync(process.argv[2], md);
" "$DOC_TEMPLATE_ENG" "$doc_dash"
assert_fails_with \
    "given_dash_bullet_when_validated_then_fails_confluence" \
    "[CONFLUENCE]" \
    bash "$DOC_VALIDATOR" "$doc_dash"
assert_passes \
    "given_dash_bullet_when_skip_confluence_flag_set_then_passes" \
    bash "$DOC_VALIDATOR" "$doc_dash" --skip-confluence-check

# 6. Standalone bold label without blank line fails with [CONFLUENCE]
doc_bold="${TEST_ROOT}/doc_bold.md"
node -e "
const fs = require('fs');
const md = fs.readFileSync(process.argv[1], 'utf8').replace('**Request:**\n\n', '**Request:**\n');
fs.writeFileSync(process.argv[2], md);
" "$DOC_TEMPLATE_ENG" "$doc_bold"
assert_fails_with \
    "given_standalone_bold_without_blank_line_when_validated_then_fails_confluence" \
    "[CONFLUENCE]" \
    bash "$DOC_VALIDATOR" "$doc_bold"

# 7. Hardcoded 3-segment JWT fails with [SECURITY]
doc_jwt="${TEST_ROOT}/doc_jwt.md"
node -e "
const fs = require('fs');
const fakeJwt = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' + 'eyJzdWIiOiIxMjM0NTY3ODkwIn0.' + 'SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
const md = fs.readFileSync(process.argv[1], 'utf8').replace('<ACCESS_TOKEN>', fakeJwt);
fs.writeFileSync(process.argv[2], md);
" "$DOC_TEMPLATE_ENG" "$doc_jwt"
assert_fails_with \
    "given_hardcoded_jwt_when_validated_then_fails_security" \
    "[SECURITY]" \
    bash "$DOC_VALIDATOR" "$doc_jwt"

# 8. Unresolved [VERIFY] marker fails with [HYGIENE] and passes with --allow-verify
doc_verify="${TEST_ROOT}/doc_verify.md"
node -e "
const fs = require('fs');
const md = fs.readFileSync(process.argv[1], 'utf8') + '\n* **Rate Quota:** [VERIFY]\n';
fs.writeFileSync(process.argv[2], md);
" "$DOC_TEMPLATE_ENG" "$doc_verify"
assert_fails_with \
    "given_unresolved_verify_marker_when_validated_then_fails_hygiene" \
    "[HYGIENE]" \
    bash "$DOC_VALIDATOR" "$doc_verify"
assert_passes \
    "given_unresolved_verify_marker_when_allow_verify_set_then_passes" \
    bash "$DOC_VALIDATOR" "$doc_verify" --allow-verify

# 9. Placeholder "..." or whitespace-only " " inside valid JSON fails with [HYGIENE]
doc_json_ph="${TEST_ROOT}/doc_json_ph.md"
node -e "
const fs = require('fs');
const md = fs.readFileSync(process.argv[1], 'utf8').replace('\"ORD_VALIDATION_ERROR\"', '\"...\"');
fs.writeFileSync(process.argv[2], md);
" "$DOC_TEMPLATE_ENG" "$doc_json_ph"
assert_fails_with \
    "given_ellipsis_string_value_in_json_when_validated_then_fails_hygiene" \
    "[HYGIENE]" \
    bash "$DOC_VALIDATOR" "$doc_json_ph"

doc_json_ws="${TEST_ROOT}/doc_json_ws.md"
node -e "
const fs = require('fs');
const md = fs.readFileSync(process.argv[1], 'utf8').replace('\"ORD_VALIDATION_ERROR\"', '\" \"');
fs.writeFileSync(process.argv[2], md);
" "$DOC_TEMPLATE_ENG" "$doc_json_ws"
assert_fails_with \
    "given_whitespace_only_string_in_json_when_validated_then_fails_hygiene" \
    "[HYGIENE]" \
    bash "$DOC_VALIDATOR" "$doc_json_ws"

# 10. Missing required H2 section fails with [SECTIONS]
doc_sec="${TEST_ROOT}/doc_sec.md"
node -e "
const fs = require('fs');
const md = fs.readFileSync(process.argv[1], 'utf8').replace('## 5. Operational & Resilience Guidelines', '## 5. Notes');
fs.writeFileSync(process.argv[2], md);
" "$DOC_TEMPLATE_ENG" "$doc_sec"
assert_fails_with \
    "given_missing_required_section_when_validated_then_fails_sections" \
    "[SECTIONS]" \
    bash "$DOC_VALIDATOR" "$doc_sec"

# 11. Missing cURL block fails with [CURL]
doc_nocurl="${TEST_ROOT}/doc_nocurl.md"
node -e "
const fs = require('fs');
const md = fs.readFileSync(process.argv[1], 'utf8').replace(/\bcurl\b/g, 'httpie');
fs.writeFileSync(process.argv[2], md);
" "$DOC_TEMPLATE_ENG" "$doc_nocurl"
assert_fails_with \
    "given_missing_curl_example_when_validated_then_fails_curl" \
    "[CURL]" \
    bash "$DOC_VALIDATOR" "$doc_nocurl"

# 12. Backticked URL in table fails with [CONFLUENCE] and passes with --skip-confluence-check
doc_bt_url="${TEST_ROOT}/doc_bt_url.md"
node -e "
const fs = require('fs');
const md = fs.readFileSync(process.argv[1], 'utf8').replace('https://api-sandbox.example.com/orders', '\`https://api-sandbox.example.com/orders\`');
fs.writeFileSync(process.argv[2], md);
" "$DOC_TEMPLATE_ENG" "$doc_bt_url"
assert_fails_with \
    "given_backticked_url_in_table_when_validated_then_fails_confluence" \
    "[CONFLUENCE]" \
    bash "$DOC_VALIDATOR" "$doc_bt_url"
assert_passes \
    "given_backticked_url_in_table_when_skip_confluence_set_then_passes" \
    bash "$DOC_VALIDATOR" "$doc_bt_url" --skip-confluence-check

# 13. Array brackets in table cell fail with [CONFLUENCE] and pass with --skip-confluence-check
doc_arr_tbl="${TEST_ROOT}/doc_arr_tbl.md"
node -e "
const fs = require('fs');
const md = fs.readFileSync(process.argv[1], 'utf8').replace('| \`customer.email\` |', '| \`parameters[].key\` |\n| \`exception.messages[].code\` |\n| \`customer.email\` |');
fs.writeFileSync(process.argv[2], md);
" "$DOC_TEMPLATE_ENG" "$doc_arr_tbl"
assert_fails_with \
    "given_array_brackets_in_table_cell_when_validated_then_fails_confluence" \
    "[CONFLUENCE]" \
    bash "$DOC_VALIDATOR" "$doc_arr_tbl"
assert_passes \
    "given_array_brackets_in_table_cell_when_skip_confluence_set_then_passes" \
    bash "$DOC_VALIDATOR" "$doc_arr_tbl" --skip-confluence-check

# 14. Bracketed regex in table cell fails with [CONFLUENCE]
doc_rx_tbl="${TEST_ROOT}/doc_rx_tbl.md"
node -e "
const fs = require('fs');
const md = fs.readFileSync(process.argv[1], 'utf8').replace('letters, digits, underscore, or hyphen (see regex below)', () => '\`^[A-Za-z0-9_-]+$\`');
fs.writeFileSync(process.argv[2], md);
" "$DOC_TEMPLATE_ENG" "$doc_rx_tbl"
assert_fails_with \
    "given_bracketed_regex_in_table_cell_when_validated_then_fails_confluence" \
    "[CONFLUENCE]" \
    bash "$DOC_VALIDATOR" "$doc_rx_tbl"

# 15. Valid Markdown link in table cell passes
doc_md_link="${TEST_ROOT}/doc_md_link.md"
node -e "
const fs = require('fs');
const md = fs.readFileSync(process.argv[1], 'utf8').replace('Open to registered sandbox credentials; synthetic test data only', '[Docs](https://docs.example.com) — sandbox credentials');
fs.writeFileSync(process.argv[2], md);
" "$DOC_TEMPLATE_ENG" "$doc_md_link"
assert_passes \
    "given_markdown_link_in_table_cell_when_validated_then_passes" \
    bash "$DOC_VALIDATOR" "$doc_md_link"

# ==============================================================================
# Results
# ==============================================================================

echo ""
echo "━━━ Results: ${PASS_COUNT} passed, ${FAIL_COUNT} failed ━━━"
[[ "$FAIL_COUNT" -eq 0 ]] || exit 1
