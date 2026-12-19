#!/usr/bin/env bash
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"
START_TIME=$(date +%s)
DIST_DIR="$CM_FRONTEND_DIR/dist"
STATIC_DIR="$CM_BACKEND_DIR/src/main/resources/static"
[ -f "$CM_FRONTEND_DIR/package.json" ] || cm_die "Frontend project not found."
[ -d "$CM_BACKEND_DIR/src/main/resources" ] || cm_die "Backend resources directory not found."
cm_require npm
cd "$CM_FRONTEND_DIR"
cm_banner "STEP 1: Installing frontend dependencies"
cm_install_frontend
cm_banner "STEP 2: Building React frontend"
npm run build
[ -f "$DIST_DIR/index.html" ] || cm_die "Frontend build output not found: $DIST_DIR/index.html"
cm_banner "STEP 3: Copying frontend to Spring Boot"
mkdir -p "$STATIC_DIR"
cp -R "$DIST_DIR/." "$STATIC_DIR/"
[ -f "$STATIC_DIR/index.html" ] || cm_die "Frontend copy failed."
cm_banner "FRONTEND BUILD SUCCESS"
printf 'Duration:    %s seconds\nSource:      %s\nDestination: %s\n' "$(( $(date +%s) - START_TIME ))" "$DIST_DIR" "$STATIC_DIR"
