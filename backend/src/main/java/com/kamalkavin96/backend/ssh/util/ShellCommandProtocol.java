package com.kamalkavin96.backend.ssh.util;

import java.util.UUID;

public record ShellCommandProtocol(
        String marker,
        String payload
) {

    public static ShellCommandProtocol create(String command) {

        String marker = "__SSH_END_"
                + UUID.randomUUID()
                    .toString()
                    .replace("-", "")
                + "__";

        String payload =
                "eval " + ShellCommandUtils.quote(command)
                + "; __ssh_exit=$?; "
                + "printf '\\n%s:%s\\n' "
                + ShellCommandUtils.quote(marker)
                + " \"$__ssh_exit\"\n";

        return new ShellCommandProtocol(
                marker,
                payload
        );
    }
}