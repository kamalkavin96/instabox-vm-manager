#!/bin/bash

# ============================================================
# PROJECT DIRECTORIES
# ============================================================

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

ENV_FILE="$ROOT_DIR/backend/.env"

# ============================================================
# VALIDATE ENVIRONMENT FILE
# ============================================================

if [ ! -f "$ENV_FILE" ]; then

    echo "ERROR: Backend environment file not found."
    echo "Expected: $ENV_FILE"

    return 1 2>/dev/null || exit 1

fi

# ============================================================
# LOAD ENVIRONMENT VARIABLES
# ============================================================

echo "Loading backend environment variables..."

set -a

source "$ENV_FILE"

set +a

echo "Backend environment variables loaded."