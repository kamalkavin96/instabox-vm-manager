package com.kamalkavin96.backend.oracle.docker;
/** Select the SSH user's Unix socket access before the operation. Never retry a mutation. */
final class OracleDockerCommands {
    private OracleDockerCommands() {}
    private static final String PREFIX = "if [ -r /var/run/docker.sock ] && [ -w /var/run/docker.sock ]; then cm_sudo=; else cm_sudo='sudo -n'; fi; ";
    static final String CURL = PREFIX + "$cm_sudo curl";
    static final String DOCKER = PREFIX + "$cm_sudo docker --host unix:///var/run/docker.sock ";

    /**
     * Probe each supported executable without a PTY or an interactive command.
     * Only fixed commands and a validated full container ID are interpolated.
     * Exit codes: 0 = bash, 10 = sh, 11 = neither could be started.
     * Do not retry an interactive command after it has started.
     */
    static String shellProbe(String container) {
        if (container == null || !container.matches("[a-f0-9]{64}"))
            throw new IllegalArgumentException("Full container ID required");
        return "if (" + DOCKER + "exec -e BASH_ENV=/dev/null -- " + container
                + " /bin/bash --noprofile --norc -c 'exit 0') >/dev/null 2>&1; then exit 0; "
                + "elif (" + DOCKER + "exec -e ENV=/dev/null -- " + container
                + " /bin/sh -c 'exit 0') >/dev/null 2>&1; then exit 10; "
                + "else exit 11; fi";
    }
}
