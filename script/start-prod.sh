#!/bin/bash

set -euo pipefail

# ============================================================
# PROJECT DIRECTORIES
# ============================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

BACKEND_DIR="$ROOT_DIR/backend"

# ============================================================
# VALIDATE JAVA
# ============================================================

if ! command -v java &> /dev/null; then

    echo "ERROR: Java is not installed."
    exit 1

fi

# ============================================================
# LOAD ENVIRONMENT VARIABLES
# ============================================================

cd "$BACKEND_DIR"

source "$SCRIPT_DIR/load-env.sh"

# ============================================================
# DETECT BUILD DIRECTORY
# ============================================================

if [ -f "pom.xml" ]; then

    OUTPUT_DIR="$BACKEND_DIR/target"

elif [ -f "build.gradle" ] || [ -f "build.gradle.kts" ]; then

    OUTPUT_DIR="$BACKEND_DIR/build/libs"

else

    echo "ERROR: Backend project not found."
    exit 1

fi

if [ ! -d "$OUTPUT_DIR" ]; then

    echo "ERROR: Build directory not found."
    echo "Run ./script/build-all.sh first."

    exit 1

fi

# ============================================================
# FIND APPLICATION JAR
# ============================================================

JAR_FILES=()

for FILE in "$OUTPUT_DIR"/*.jar; do

    [ -f "$FILE" ] || continue

    case "$FILE" in

        *-plain.jar|*-sources.jar|*-javadoc.jar|*-tests.jar)
            continue
            ;;

    esac

    JAR_FILES+=("$FILE")

done

if [ ${#JAR_FILES[@]} -eq 0 ]; then

    echo "ERROR: Application JAR not found."
    echo "Run ./script/build-all.sh first."

    exit 1

fi

if [ ${#JAR_FILES[@]} -gt 1 ]; then

    echo "ERROR: Multiple application JAR files found."

    printf '%s\n' "${JAR_FILES[@]}"

    exit 1

fi

JAR_FILE="${JAR_FILES[0]}"

# ============================================================
# START APPLICATION
# ============================================================

echo ""
echo "========================================"
echo " STARTING CLOUD MANAGER"
echo "========================================"
echo ""
echo "JAR:     $JAR_FILE"
echo "Profile: ${SPRING_PROFILES_ACTIVE:-default}"
echo "Port:    ${SERVER_PORT:-8080}"
echo ""
echo "Application is starting..."
echo ""

exec java -jar "$JAR_FILE" "$@"