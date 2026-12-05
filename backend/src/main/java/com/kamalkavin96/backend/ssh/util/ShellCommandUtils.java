package com.kamalkavin96.backend.ssh.util;

public final class ShellCommandUtils {

    private ShellCommandUtils() {
    }

    public static String quote(String value) {

        if (value == null) {
            throw new IllegalArgumentException(
                    "Shell argument cannot be null");
        }

        if (value.indexOf('\0') >= 0) {
            throw new IllegalArgumentException(
                    "Shell argument contains a null character");
        }

        return "'" + value.replace("'", "'\"'\"'") + "'";
    }

    public static String withWorkingDirectory(
            String command,
            String workingDirectory) {

        if (command == null || command.isBlank()) {
            throw new IllegalArgumentException(
                    "Command is required");
        }

        if (workingDirectory == null
                || workingDirectory.isBlank()) {

            return command;
        }

        return "cd -- "
                + quote(workingDirectory)
                + " && "
                + command;
    }
}