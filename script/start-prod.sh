#!/usr/bin/env bash
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"
# Optional explicit JAR selection; remaining arguments go to Spring Boot.
JAR_OVERRIDE=""
if [ "${1:-}" = "--jar" ]; then
    [ "$#" -ge 2 ] || cm_die "--jar requires a path."
    JAR_OVERRIDE="$2"
    if cm_windows; then JAR_OVERRIDE="$(cygpath -u "$JAR_OVERRIDE")"; fi
    case "$JAR_OVERRIDE" in /*) ;; *) JAR_OVERRIDE="$PWD/$JAR_OVERRIDE";; esac
    shift 2
fi
if [ "${1:-}" = "--help" ]; then
    echo "Usage: bash script/start-prod.sh [--jar PATH] [Spring Boot arguments]"
    exit 0
fi
cd "$CM_BACKEND_DIR"
source "$CM_SCRIPT_DIR/load-env.sh"
cm_prepare_java
if [ -n "$JAR_OVERRIDE" ]; then
    [ -f "$JAR_OVERRIDE" ] || cm_die "JAR not found: $JAR_OVERRIDE"
    JAR_FILE="$JAR_OVERRIDE"
else
    cm_detect_backend
    [ -d "$CM_OUTPUT_DIR" ] || cm_die "Build directory missing. Run build-all.sh first."
    JAR_FILES=()
    JAR_COUNT=0
    for file in "$CM_OUTPUT_DIR"/*.jar; do
        [ -f "$file" ] || continue
        case "$file" in *-plain.jar|*-sources.jar|*-javadoc.jar|*-tests.jar) continue;; esac
        JAR_FILES+=("$file")
        JAR_COUNT=$((JAR_COUNT + 1))
    done
    [ "$JAR_COUNT" -gt 0 ] || cm_die "No application JAR found. Run build-all.sh first."
    if [ "$JAR_COUNT" -gt 1 ]; then
        printf '%s\n' "${JAR_FILES[@]}" >&2
        cm_die "Multiple candidate JARs. Select one with --jar PATH."
    fi
    JAR_FILE="${JAR_FILES[0]}"
fi
cm_banner "STARTING CLOUD MANAGER"
printf 'JAR: %s\nJava: %s\n' "$JAR_FILE" "$JAVA_HOME"
if cm_windows; then JAR_FILE="$(cygpath -w "$JAR_FILE")"; fi
exec java -jar "$JAR_FILE" "$@"
