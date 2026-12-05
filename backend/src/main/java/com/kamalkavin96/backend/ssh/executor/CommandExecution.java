package com.kamalkavin96.backend.ssh.executor;

public record CommandExecution(
        String stdout,
        String stderr,
        Integer exitCode,
        boolean timedOut,
        boolean truncated
) {

    public static CommandExecution timeout(String message) {

        return new CommandExecution(
                "",
                message,
                null,
                true,
                false
        );
    }

    public boolean success() {

        return !timedOut
                && exitCode != null
                && exitCode == 0;
    }
}