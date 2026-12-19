#!/usr/bin/env bash
# Source this script in the shell that will launch the backend.
cm_load_env() {
    local env_file env_text had_allexport=false status=0
    env_file="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/backend/.env"
    if [ ! -f "$env_file" ] || [ ! -r "$env_file" ]; then
        printf 'ERROR: Backend environment file missing or unreadable: %s\n' "$env_file" >&2
        return 1
    fi
    # Normalize Windows CRLF in memory without modifying the original .env.
    env_text="$(sed 's/\r$//' "$env_file")" || return 1
    if ! bash -n <<< "$env_text"; then
        printf 'ERROR: .env must use trusted shell-compatible assignments.\n' >&2
        return 1
    fi
    case "$-" in *a*) had_allexport=true;; esac
    echo "Loading backend environment variables..."
    set -a
    # Avoid printing secret values and preserve quoting in the trusted file.
    source <(printf '%s\n' "$env_text") || status=$?
    if [ "$had_allexport" = false ]; then set +a; fi
    unset env_text
    if [ "$status" -ne 0 ]; then
        printf 'ERROR: Failed to load backend environment.\n' >&2
        return "$status"
    fi
    echo "Backend environment variables loaded."
}
if [ "${BASH_SOURCE[0]}" = "$0" ]; then
    echo "Use: source script/load-env.sh (running directly cannot export to the parent shell)." >&2
    exit 1
fi
cm_load_env || return $?
