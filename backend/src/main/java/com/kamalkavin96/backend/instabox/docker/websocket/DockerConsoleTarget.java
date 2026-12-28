package com.kamalkavin96.backend.instabox.docker.websocket;

import java.util.Set;

/** Validated console target. No request value is used as a shell option or command. */
record DockerConsoleTarget(String machine, String container, Mode mode, int tail, boolean timestamps) {
    private static final String CLI = "sudo -n docker --host unix:///var/run/docker.sock ";
    private static final Set<Integer> TAILS = Set.of(0, 100, 200, 500, 1000);
    private static final String TERMINAL_ENV = "--env TERM=xterm-256color --env COLORTERM=truecolor ";

    enum Mode {
        LOGS, BASH, SH, ROOT_BASH, ROOT_SH;

        static Mode fromWire(String value) {
            return switch (value) {
                case "logs" -> LOGS;
                case "bash" -> BASH;
                case "sh" -> SH;
                case "root-bash" -> ROOT_BASH;
                case "root-sh" -> ROOT_SH;
                default -> throw new IllegalArgumentException("Invalid console mode");
            };
        }
    }

    DockerConsoleTarget {
        if (machine == null || !machine.matches("m_[a-z2-7]{26}")
                || container == null || !container.matches("[a-f0-9]{64}")
                || mode == null || !TAILS.contains(tail)) {
            throw new IllegalArgumentException("Invalid Docker console target");
        }
    }

    static DockerConsoleTarget fromWire(String machine, String container, String mode,
                                       String tail, String timestamps) {
        if (mode == null || (timestamps != null && !Set.of("true", "false").contains(timestamps))) {
            throw new IllegalArgumentException("Invalid Docker console options");
        }
        return new DockerConsoleTarget(machine, container, Mode.fromWire(mode),
                tail == null ? 200 : Integer.parseInt(tail), !"false".equals(timestamps));
    }

    boolean logs() { return mode == Mode.LOGS; }
    boolean root() { return mode == Mode.ROOT_BASH || mode == Mode.ROOT_SH; }

    String command() {
        if (logs()) {
            return CLI + "logs --follow --tail " + tail + (timestamps ? " --timestamps" : "") + " -- " + container;
        }
        // UID and primary GID 0 inside the target container. Do not add --privileged,
        // change its configured user, or run a root shell directly on the host.
        String shell = switch (mode) {
            case BASH, ROOT_BASH -> "/bin/bash";
            case SH, ROOT_SH -> "/bin/sh";
            default -> throw new IllegalStateException("Not a shell mode");
        };
        // Advertise the xterm PTY inside the exec process, independent of a
        // container's existing TERM. No profile, prompt or stored env edits.
        return CLI + "exec -it " + TERMINAL_ENV + (root() ? "--user 0:0 " : "") + "-- " + container + " " + shell;
    }
}
