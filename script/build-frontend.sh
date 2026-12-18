#!/bin/bash

set -euo pipefail

# ============================================================
# PROJECT DIRECTORIES
# ============================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

FRONTEND_DIR="$ROOT_DIR/frontend"
BACKEND_DIR="$ROOT_DIR/backend"

DIST_DIR="$FRONTEND_DIR/dist"
STATIC_DIR="$BACKEND_DIR/src/main/resources/static"

START_TIME=$(date +%s)

# ============================================================
# VALIDATION
# ============================================================

if [ ! -f "$FRONTEND_DIR/package.json" ]; then

    echo "ERROR: Frontend project not found."
    exit 1

fi

if [ ! -d "$BACKEND_DIR/src/main/resources" ]; then

    echo "ERROR: Backend resources directory not found."
    exit 1

fi

if ! command -v npm &> /dev/null; then

    echo "ERROR: NPM is not installed."
    exit 1

fi

cd "$FRONTEND_DIR"

# ============================================================
# INSTALL DEPENDENCIES
# ============================================================

echo ""
echo "========================================"
echo " STEP 1: Installing frontend dependencies"
echo "========================================"

if [ -f "package-lock.json" ]; then

    npm ci

else

    npm install

fi

# ============================================================
# BUILD FRONTEND
# ============================================================

echo ""
echo "========================================"
echo " STEP 2: Building React frontend"
echo "========================================"

npm run build

# ============================================================
# VALIDATE BUILD
# ============================================================

if [ ! -f "$DIST_DIR/index.html" ]; then

    echo "ERROR: Frontend build output not found."
    exit 1

fi

# ============================================================
# COPY STATIC RESOURCES
# ============================================================

echo ""
echo "========================================"
echo " STEP 3: Copying frontend to Spring Boot"
echo "========================================"

mkdir -p "$STATIC_DIR"

cp -R "$DIST_DIR/." "$STATIC_DIR/"

# ============================================================
# VERIFY
# ============================================================

if [ ! -f "$STATIC_DIR/index.html" ]; then

    echo "ERROR: Frontend installation failed."
    exit 1

fi

# ============================================================
# BUILD SUMMARY
# ============================================================

END_TIME=$(date +%s)

DURATION=$((END_TIME - START_TIME))

echo ""
echo "========================================"
echo " FRONTEND BUILD SUCCESS"
echo "========================================"
echo ""
echo "Duration:    ${DURATION} seconds"
echo "Source:      $DIST_DIR"
echo "Destination: $STATIC_DIR"
echo ""
echo "Frontend is ready for Spring Boot."