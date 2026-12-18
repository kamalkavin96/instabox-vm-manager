#!/bin/bash

set -euo pipefail

# ============================================================
# PROJECT DIRECTORIES
# ============================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

BACKEND_DIR="$ROOT_DIR/backend"

START_TIME=$(date +%s)

# ============================================================
# BUILD OPTIONS
# ============================================================

SKIP_TESTS=false

for ARG in "$@"; do

    case "$ARG" in

        --skip-tests)
            SKIP_TESTS=true
            ;;

        *)
            echo "Unknown argument: $ARG"
            exit 1
            ;;

    esac

done

# ============================================================
# BUILD FRONTEND
# ============================================================

echo ""
echo "========================================"
echo " STEP 1: Building frontend"
echo "========================================"

bash "$SCRIPT_DIR/build-frontend.sh"

# ============================================================
# LOAD BACKEND ENVIRONMENT
# ============================================================

echo ""
echo "========================================"
echo " STEP 2: Loading backend environment"
echo "========================================"

cd "$BACKEND_DIR"

source "$SCRIPT_DIR/load-env.sh"

# ============================================================
# BUILD BACKEND
# ============================================================

echo ""
echo "========================================"
echo " STEP 3: Building Spring Boot"
echo "========================================"

if [ "$SKIP_TESTS" = true ]; then

    echo "Tests: SKIPPED"

else

    echo "Tests: ENABLED"

fi

if [ -f "mvnw" ]; then

    if [ "$SKIP_TESTS" = true ]; then

        bash ./mvnw clean package -DskipTests

    else

        bash ./mvnw clean package

    fi

    OUTPUT_DIR="$BACKEND_DIR/target"

elif [ -f "pom.xml" ]; then

    if [ "$SKIP_TESTS" = true ]; then

        mvn clean package -DskipTests

    else

        mvn clean package

    fi

    OUTPUT_DIR="$BACKEND_DIR/target"

elif [ -f "gradlew" ]; then

    if [ "$SKIP_TESTS" = true ]; then

        bash ./gradlew clean bootJar -x test

    else

        bash ./gradlew clean test bootJar

    fi

    OUTPUT_DIR="$BACKEND_DIR/build/libs"

elif [ -f "build.gradle" ] || [ -f "build.gradle.kts" ]; then

    if [ "$SKIP_TESTS" = true ]; then

        gradle clean bootJar -x test

    else

        gradle clean test bootJar

    fi

    OUTPUT_DIR="$BACKEND_DIR/build/libs"

else

    echo "ERROR: Maven or Gradle project not found."
    exit 1

fi

# ============================================================
# BUILD SUMMARY
# ============================================================

END_TIME=$(date +%s)

DURATION=$((END_TIME - START_TIME))

echo ""
echo "========================================"
echo " CLOUD MANAGER BUILD SUCCESS"
echo "========================================"
echo ""
echo "Duration: ${DURATION} seconds"
echo "Output:   $OUTPUT_DIR"
echo ""
echo "Generated JAR files:"
echo ""

find "$OUTPUT_DIR" -maxdepth 1 -type f -name "*.jar" -print

echo ""
echo "Frontend and backend packaged successfully."