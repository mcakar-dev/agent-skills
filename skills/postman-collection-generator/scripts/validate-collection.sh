#!/usr/bin/env bash

# ==============================================================================
# Postman Collection v2.1 Static Validator Wrapper
#
# Usage:
#   validate-collection.sh <file-or-dir>... [--env <env-template.json>] [--check-shared <folder-name>]
# ==============================================================================

set -euo pipefail

VAL_COL_SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly VAL_COL_SCRIPT_DIR

VAL_COL_JS="${VAL_COL_SCRIPT_DIR}/validate-collection.js"
readonly VAL_COL_JS

if ! command -v node >/dev/null 2>&1; then
    echo "Error: Node.js (>= 18) is required to run validate-collection.js" >&2
    exit 1
fi

if [[ ! -f "$VAL_COL_JS" ]]; then
    echo "Error: Validator script not found: ${VAL_COL_JS}" >&2
    exit 1
fi

exec node "$VAL_COL_JS" "$@"
