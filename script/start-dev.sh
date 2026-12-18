#!/bin/bash

set -euo pipefail

# ============================================================
# PROJECT DIRECTORIES
# ============================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

FRONTEND_DIR="$ROOT_DIR/frontend"
BACKEND_DIR="$ROOT_DIR/backend"

# ============================================================
# START BACKEND
# ============================================================

start_backend() {

    cd "$BACKEND_DIR"

    source "$SCRIPT_DIR/load-env.sh"

    echo "========================================"
    echo " Starting Spring Boot"
    echo "========================================"

    if [ -f "mvnw" ]; then

        exec bash ./mvnw spring-boot:run

    elif [ -f "pom.xml" ]; then

        exec mvn spring-boot:run

    elif [ -f "gradlew" ]; then

        exec bash ./gradlew bootRun

    elif [ -f "build.gradle" ] || [ -f "build.gradle.kts" ]; then

        exec gradle bootRun

    else

        echo "ERROR: Backend project not found."
        exit 1

    fi

}

# ============================================================
# START FRONTEND
# ============================================================

start_frontend() {

    cd "$FRONTEND_DIR"

    echo "========================================"
    echo " Starting React frontend"
    echo "========================================"

    exec npm run dev

}

# ============================================================
# DIRECT EXECUTION MODE
# ============================================================

case "${1:-}" in

    backend)
        start_backend
        ;;

    frontend)
        start_frontend
        ;;

esac

# ============================================================
# VALIDATION
# ============================================================

if [ ! -f "$FRONTEND_DIR/package.json" ]; then

    echo "ERROR: Frontend project not found."
    exit 1

fi

if [ ! -d "$BACKEND_DIR" ]; then

    echo "ERROR: Backend project not found."
    exit 1

fi

# ============================================================
# LAUNCH TERMINALS
# ============================================================

case "$(uname -s)" in

    Darwin*)

        echo "Detected macOS..."

        osascript - "$SCRIPT_DIR/start-dev.sh" <<'APPLESCRIPT'
on run argv

    set scriptPath to quoted form of (item 1 of argv)

    tell application "Terminal"

        do script ("bash " & scriptPath & " backend")

        do script ("bash " & scriptPath & " frontend")

        activate

    end tell

end run
APPLESCRIPT

        ;;

    Linux*)

        echo "Detected Linux..."

        if command -v gnome-terminal &> /dev/null; then

            gnome-terminal --title="Backend" -- \
                bash "$SCRIPT_DIR/start-dev.sh" backend

            gnome-terminal --title="Frontend" -- \
                bash "$SCRIPT_DIR/start-dev.sh" frontend

        elif command -v konsole &> /dev/null; then

            konsole --new-tab -e \
                bash "$SCRIPT_DIR/start-dev.sh" backend &

            konsole --new-tab -e \
                bash "$SCRIPT_DIR/start-dev.sh" frontend &

        elif command -v xterm &> /dev/null; then

            xterm -T "Backend" -e \
                bash "$SCRIPT_DIR/start-dev.sh" backend &

            xterm -T "Frontend" -e \
                bash "$SCRIPT_DIR/start-dev.sh" frontend &

        else

            echo "ERROR: No supported terminal emulator found."
            echo ""
            echo "Start the applications separately:"
            echo "bash script/start-dev.sh backend"
            echo "bash script/start-dev.sh frontend"

            exit 1

        fi

        ;;

    *)

        echo "Unsupported operating system: $(uname -s)"
        exit 1

        ;;

esac

echo ""
echo "========================================"
echo " Cloud Manager development started"
echo "========================================"
echo ""
echo "Frontend: http://localhost:5173"
echo "Backend:  http://localhost:8080"