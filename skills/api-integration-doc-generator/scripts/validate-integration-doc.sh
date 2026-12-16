#!/usr/bin/env bash

# ==============================================================================
# API Integration Guide Static Validator Wrapper
#
# Usage:
#   validate-integration-doc.sh <file-or-dir>... [--allow-verify] [--skip-confluence-check]
# ==============================================================================

set -euo pipefail

VAL_DOC_SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly VAL_DOC_SCRIPT_DIR

VAL_DOC_JS="${VAL_DOC_SCRIPT_DIR}/validate-integration-doc.js"
readonly VAL_DOC_JS

if ! command -v node >/dev/null 2>&1; then
    echo "Error: Node.js (>= 18) is required to run validate-integration-doc.js" >&2
    exit 1
fi

if [[ ! -f "$VAL_DOC_JS" ]]; then
    echo "Error: Validator script not found: ${VAL_DOC_JS}" >&2
    exit 1
fi

exec node "$VAL_DOC_JS" "$@"
