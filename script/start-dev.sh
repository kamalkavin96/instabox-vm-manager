#!/usr/bin/env bash
set -euo pipefail
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"

start_backend() {
    cd "$CM_BACKEND_DIR"
    source "$CM_SCRIPT_DIR/load-env.sh"
    cm_prepare_java
    cm_select_build_tool
    cm_banner "Starting Spring Boot"
    if [ "$CM_BUILD_KIND" = maven ]; then
        exec "${CM_BUILD_CMD[@]}" spring-boot:run
    else
        exec "${CM_BUILD_CMD[@]}" bootRun
    fi
}
start_frontend() {
    cd "$CM_FRONTEND_DIR"
    cm_require npm
    if [ ! -d node_modules ]; then cm_install_frontend; fi
    cm_banner "Starting React frontend"
    exec npm run dev
}

case "${1:-}" in
    backend) start_backend;;
    frontend) start_frontend;;
    "") ;;
    -h|--help) echo "Usage: bash script/start-dev.sh [backend|frontend]"; exit 0;;
    *) cm_die "Unknown argument: $1";;
esac
[ -f "$CM_FRONTEND_DIR/package.json" ] || cm_die "Frontend project not found."
cm_detect_backend

case "$CM_OS" in
    Darwin*)
        cm_require osascript
        osascript - "$CM_SCRIPT_DIR/start-dev.sh" <<'APPLESCRIPT'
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
    MINGW*|MSYS*|CYGWIN*)
        cm_require powershell.exe
        cm_require cygpath
        bash_path="$(command -v bash)"
        if [ -f "$bash_path.exe" ]; then bash_path="$bash_path.exe"; fi
        export CLOUD_MANAGER_BASH="$(cygpath -w "$bash_path")"
        export CLOUD_MANAGER_SCRIPT="$(cygpath -w "$CM_SCRIPT_DIR/start-dev.sh")"
        export CLOUD_MANAGER_ROOT="$(cygpath -w "$CM_ROOT_DIR")"
        # Use PowerShell only to open the two independent Bash consoles.
        MSYS2_ARG_CONV_EXCL='*' powershell.exe -NoProfile -Command '
            $ErrorActionPreference = "Stop"
            $quote = [char]34
            foreach ($mode in @("backend", "frontend")) {
                $arguments = [string]$quote + $env:CLOUD_MANAGER_SCRIPT + $quote + " " + $mode
                Start-Process -FilePath $env:CLOUD_MANAGER_BASH -ArgumentList $arguments -WorkingDirectory $env:CLOUD_MANAGER_ROOT
            }
        '
        ;;
    Linux*|FreeBSD*|OpenBSD*|NetBSD*)
        if [ -n "${DISPLAY:-}${WAYLAND_DISPLAY:-}" ] && command -v gnome-terminal >/dev/null 2>&1; then
            gnome-terminal --title=Backend -- bash "$CM_SCRIPT_DIR/start-dev.sh" backend
            gnome-terminal --title=Frontend -- bash "$CM_SCRIPT_DIR/start-dev.sh" frontend
        elif [ -n "${DISPLAY:-}${WAYLAND_DISPLAY:-}" ] && command -v konsole >/dev/null 2>&1; then
            konsole --new-tab -e bash "$CM_SCRIPT_DIR/start-dev.sh" backend &
            konsole --new-tab -e bash "$CM_SCRIPT_DIR/start-dev.sh" frontend &
        elif [ -n "${DISPLAY:-}" ] && command -v xterm >/dev/null 2>&1; then
            xterm -T Backend -e bash "$CM_SCRIPT_DIR/start-dev.sh" backend &
            xterm -T Frontend -e bash "$CM_SCRIPT_DIR/start-dev.sh" frontend &
        else
            printf 'No supported desktop terminal. Run in two shells:\n  bash script/start-dev.sh backend\n  bash script/start-dev.sh frontend\n' >&2
            exit 1
        fi
        ;;
    *)
        printf 'No desktop launcher for %s. Run backend and frontend modes in separate Bash shells.\n' "$CM_OS" >&2
        exit 1
        ;;
esac
cm_banner "Cloud Manager development launched"
echo "Frontend: http://localhost:5173"
echo "Backend:  http://localhost:8080"
