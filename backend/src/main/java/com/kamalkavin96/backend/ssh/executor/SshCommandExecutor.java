package com.kamalkavin96.backend.ssh.executor;

import com.kamalkavin96.backend.ssh.session.SshSession;

import java.io.IOException;

public interface SshCommandExecutor {

    CommandExecution execute(
            SshSession session,
            String command,
            int timeoutMs,
            int maxOutputBytes
    ) throws IOException;
}