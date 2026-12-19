#!/usr/bin/env bash
# Shared helpers. Source this file; do not run it directly.
CM_SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CM_ROOT_DIR="$(cd "$CM_SCRIPT_DIR/.." && pwd)"
CM_FRONTEND_DIR="$CM_ROOT_DIR/frontend"
CM_BACKEND_DIR="$CM_ROOT_DIR/backend"
CM_OS="$(uname -s)"

cm_die() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }
cm_banner() { printf '\n========================================\n %s\n========================================\n' "$*"; }
cm_windows() { case "$CM_OS" in MINGW*|MSYS*|CYGWIN*) return 0;; *) return 1;; esac; }
cm_require() { command -v "$1" >/dev/null 2>&1 || cm_die "$1 is not installed or not on PATH."; }

# Select Java consistently for Maven, Gradle and production startup.
cm_prepare_java() {
    local home_path settings
    if [ -n "${JAVA_HOME:-}" ]; then
        home_path="$JAVA_HOME"
    else
        cm_require java
        settings="$(java -XshowSettings:properties -version 2>&1)" ||
            cm_die "Cannot start Java. Install JDK 25 and configure JAVA_HOME."
        home_path="$(printf '%s\n' "$settings" | sed -n 's/^[[:space:]]*java.home = //p' | head -n 1)"
        home_path="${home_path%$'\r'}"
        [ -n "$home_path" ] || cm_die "Cannot determine JAVA_HOME. Set it to your JDK installation."
    fi
    if cm_windows; then
        cm_require cygpath
        home_path="$(cygpath -u "$home_path")"
        [ -x "$home_path/bin/java.exe" ] || cm_die "Invalid JAVA_HOME: $home_path"
        export JAVA_HOME="$(cygpath -w "$home_path")"
    else
        [ -x "$home_path/bin/java" ] || cm_die "Invalid JAVA_HOME: $home_path"
        export JAVA_HOME="$home_path"
    fi
    export PATH="$home_path/bin:$PATH"
}

cm_detect_backend() {
    if [ -f "$CM_BACKEND_DIR/pom.xml" ]; then
        CM_BUILD_KIND=maven
        CM_OUTPUT_DIR="$CM_BACKEND_DIR/target"
    elif [ -f "$CM_BACKEND_DIR/build.gradle" ] || [ -f "$CM_BACKEND_DIR/build.gradle.kts" ]; then
        CM_BUILD_KIND=gradle
        CM_OUTPUT_DIR="$CM_BACKEND_DIR/build/libs"
    else
        cm_die "No Maven or Gradle project found in $CM_BACKEND_DIR"
    fi
}

# Run from backend/. Prefer the native wrapper on Windows.
cm_select_build_tool() {
    cm_detect_backend
    if [ "$CM_BUILD_KIND" = maven ]; then
        if cm_windows; then
            if [ -f mvnw.cmd ]; then
                cm_require cmd.exe
                CM_BUILD_CMD=(env 'MSYS2_ARG_CONV_EXCL=*' 'MSYS_NO_PATHCONV=1' cmd.exe /d /c mvnw.cmd)
            elif command -v mvn.cmd >/dev/null 2>&1; then
                CM_BUILD_CMD=(env 'MSYS2_ARG_CONV_EXCL=*' 'MSYS_NO_PATHCONV=1' cmd.exe /d /c mvn.cmd)
            elif command -v mvn >/dev/null 2>&1; then
                CM_BUILD_CMD=(mvn)
            else
                cm_die "Windows Maven wrapper (mvnw.cmd) is missing and Maven is not installed."
            fi
        elif [ -f mvnw ]; then
            CM_BUILD_CMD=(bash ./mvnw)
        else
            cm_require mvn
            CM_BUILD_CMD=(mvn)
        fi
    else
        if cm_windows; then
            if [ -f gradlew.bat ]; then
                cm_require cmd.exe
                CM_BUILD_CMD=(env 'MSYS2_ARG_CONV_EXCL=*' 'MSYS_NO_PATHCONV=1' cmd.exe /d /c gradlew.bat)
            elif command -v gradle.bat >/dev/null 2>&1; then
                CM_BUILD_CMD=(env 'MSYS2_ARG_CONV_EXCL=*' 'MSYS_NO_PATHCONV=1' cmd.exe /d /c gradle.bat)
            elif command -v gradle >/dev/null 2>&1; then
                CM_BUILD_CMD=(gradle)
            else
                cm_die "Windows Gradle wrapper (gradlew.bat) is missing and Gradle is not installed."
            fi
        elif [ -f gradlew ]; then
            CM_BUILD_CMD=(bash ./gradlew)
        else
            cm_require gradle
            CM_BUILD_CMD=(gradle)
        fi
    fi
    printf 'Build tool: %s (%s)\n' "$CM_BUILD_KIND" "$CM_OS"
}

# Preserve the existing non-destructive copy behavior.
cm_install_frontend() {
    cm_require npm
    if [ -f package-lock.json ]; then npm ci; else npm install; fi
}
