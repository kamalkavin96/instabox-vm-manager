#!/usr/bin/env bash
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"
START_TIME=$(date +%s)
SKIP_TESTS=false
BACKEND_ONLY=false
for arg in "$@"; do
    case "$arg" in
        --skip-tests) SKIP_TESTS=true;;
        --backend-only) BACKEND_ONLY=true;;
        -h|--help) echo "Usage: bash script/build-all.sh [--skip-tests] [--backend-only]"; exit 0;;
        *) cm_die "Unknown argument: $arg";;
    esac
done
cm_detect_backend
if [ "$BACKEND_ONLY" = true ]; then
    [ -f "$CM_BACKEND_DIR/src/main/resources/static/index.html" ] ||
        cm_die "No copied frontend build found. Run build-frontend.sh first."
    cm_banner "STEP 1: Reusing existing frontend build"
else
    cm_banner "STEP 1: Building frontend"
    bash "$CM_SCRIPT_DIR/build-frontend.sh"
fi
cm_banner "STEP 2: Loading backend environment"
cd "$CM_BACKEND_DIR"
source "$CM_SCRIPT_DIR/load-env.sh"
cm_prepare_java
cm_select_build_tool
cm_banner "STEP 3: Building Spring Boot"
if [ "$SKIP_TESTS" = true ]; then echo "Tests: SKIPPED"; else echo "Tests: ENABLED"; fi
if [ "$CM_BUILD_KIND" = maven ]; then
    if [ "$SKIP_TESTS" = true ]; then
        "${CM_BUILD_CMD[@]}" clean package -DskipTests
    else
        "${CM_BUILD_CMD[@]}" clean package
    fi
else
    if [ "$SKIP_TESTS" = true ]; then
        "${CM_BUILD_CMD[@]}" clean bootJar -x test
    else
        "${CM_BUILD_CMD[@]}" clean test bootJar
    fi
fi
[ -d "$CM_OUTPUT_DIR" ] || cm_die "Build output directory missing: $CM_OUTPUT_DIR"
cm_banner "CLOUD MANAGER BUILD SUCCESS"
printf 'Duration: %s seconds\nOutput:   %s\nGenerated JAR files:\n' "$(( $(date +%s) - START_TIME ))" "$CM_OUTPUT_DIR"
find "$CM_OUTPUT_DIR" -maxdepth 1 -type f -name '*.jar' -print
