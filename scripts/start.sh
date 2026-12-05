#!/bin/bash

# Get the absolute path of the root folder
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Determine the Spring Boot run command (Maven vs Gradle)
if [ -f "$ROOT_DIR/backend/mvnw" ] || [ -f "$ROOT_DIR/backend/pom.xml" ]; then
    BACKEND_CMD="./mvnw spring-boot:run"
elif [ -f "$ROOT_DIR/backend/gradlew" ] || [ -f "$ROOT_DIR/backend/build.gradle" ]; then
    BACKEND_CMD="./gradlew bootRun"
else
    echo "Error: Neither Maven nor Gradle project found in backend folder."
    exit 1
fi

FRONTEND_CMD="npm run dev"

# Detect Operating System and launch terminals
case "$(uname -s)" in
    Darwin*)
        echo "Detected macOS..."
        osascript -e "tell application \"Terminal\" to do script \"cd '$ROOT_DIR/backend' && $BACKEND_CMD\""
        osascript -e "tell application \"Terminal\" to do script \"cd '$ROOT_DIR/frontend' && $FRONTEND_CMD\""
        ;;

    Linux*)
        echo "Detected Linux..."
        if command -v gnome-terminal &> /dev/null; then
            gnome-terminal --title="Backend" -- bash -c "cd '$ROOT_DIR/backend' && $BACKEND_CMD; exec bash"
            gnome-terminal --title="Frontend" -- bash -c "cd '$ROOT_DIR/frontend' && $FRONTEND_CMD; exec bash"
        elif command -v konsole &> /dev/null; then
            konsole --new-tab -e bash -c "cd '$ROOT_DIR/backend' && $BACKEND_CMD; exec bash" &
            konsole --new-tab -e bash -c "cd '$ROOT_DIR/frontend' && $FRONTEND_CMD; exec bash" &
        elif command -v xfce4-terminal &> /dev/null; then
            xfce4-terminal --title="Backend" -e "bash -c \"cd '$ROOT_DIR/backend' && $BACKEND_CMD; exec bash\"" &
            xfce4-terminal --title="Frontend" -e "bash -c \"cd '$ROOT_DIR/frontend' && $FRONTEND_CMD; exec bash\"" &
        elif command -v xterm &> /dev/null; then
            xterm -T "Backend" -e "bash -c \"cd '$ROOT_DIR/backend' && $BACKEND_CMD; exec bash\"" &
            xterm -T "Frontend" -e "bash -c \"cd '$ROOT_DIR/frontend' && $FRONTEND_CMD; exec bash\"" &
        else
            echo "Error: No supported Linux terminal emulator found."
            exit 1
        fi
        ;;

    CYGWIN*|MINGW*|MSYS*)
        echo "Detected Windows (Git Bash)..."
        # Use mvnw.cmd / gradlew.bat if running in native Windows cmd, or standard wrapper in Git Bash
        start bash -c "cd '$ROOT_DIR/backend' && $BACKEND_CMD; exec bash"
        start bash -c "cd '$ROOT_DIR/frontend' && $FRONTEND_CMD; exec bash"
        ;;

    *)
        echo "Unsupported OS: $(uname -s)"
        exit 1
        ;;
esac
