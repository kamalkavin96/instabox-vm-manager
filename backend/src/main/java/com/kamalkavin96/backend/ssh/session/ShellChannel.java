package com.kamalkavin96.backend.ssh.session;

import com.kamalkavin96.backend.ssh.util.SshResourceUtils;

import net.schmizz.sshj.connection.channel.direct.Session;

import java.io.Closeable;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.concurrent.atomic.AtomicBoolean;

public final class ShellChannel implements Closeable {

    private final Session session;
    private final Session.Shell shell;

    private final AtomicBoolean closed =
            new AtomicBoolean(false);

    public ShellChannel(
            Session session,
            Session.Shell shell) {

        this.session = session;
        this.shell = shell;
    }

    public InputStream input() {
        return shell.getInputStream();
    }

    public OutputStream output() {
        return shell.getOutputStream();
    }

    public boolean isOpen() {
        return !closed.get() && shell.isOpen();
    }

    @Override
    public void close() {

        if (!closed.compareAndSet(false, true)) {
            return;
        }

        SshResourceUtils.closeQuietly(shell);
        SshResourceUtils.closeQuietly(session);
    }
}