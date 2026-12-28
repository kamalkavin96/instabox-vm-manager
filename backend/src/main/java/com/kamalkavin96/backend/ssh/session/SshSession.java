package com.kamalkavin96.backend.ssh.session;

import com.kamalkavin96.backend.ssh.model.SshConnectionConfig;
import com.kamalkavin96.backend.ssh.util.SshResourceUtils;

import net.schmizz.sshj.SSHClient;
import net.schmizz.sshj.sftp.SFTPClient;
import net.schmizz.sshj.connection.channel.direct.Session;

import java.io.Closeable;
import java.io.IOException;
import java.util.concurrent.atomic.AtomicBoolean;

public final class SshSession implements Closeable {
    private final SSHClient client;
    private final SshConnectionConfig config;
    private final PersistentShell persistentShell;
    private final Runnable onClose;
    private final AtomicBoolean closed = new AtomicBoolean(false);

    public SshSession(SSHClient client, SshConnectionConfig config) {
        this(client, config, () -> {});
    }

    public SshSession(SSHClient client, SshConnectionConfig config, Runnable onClose) {
        this.onClose = onClose;
        this.client = client;
        this.config = config;
        this.persistentShell = new PersistentShell(this);
    }

    public Session openChannel() throws IOException {
        ensureAlive();
        Session channel = client.startSession();
        if (closed.get()) {
            SshResourceUtils.closeQuietly(channel);
            throw new IOException("SSH session is closed");
        }
        return channel;
    }

    public SFTPClient openSftpChannel() throws IOException {
        ensureAlive();
        SFTPClient channel = client.newSFTPClient();
        if (!isAlive()) {
            SshResourceUtils.closeQuietly(channel);
            throw new IOException("SSH transport is unavailable");
        }
        return channel;
    }

    public boolean isAlive() {
        return !closed.get() && client.isConnected() && client.isAuthenticated();
    }

    public SshConnectionConfig config() {
        return config;
    }

    public PersistentShell persistentShell() {
        return persistentShell;
    }

    public void ensureAlive() throws IOException {
        if (!isAlive()) {
            throw new IOException("SSH transport is unavailable");
        }
    }

    @Override
    public void close() {
        if (!closed.compareAndSet(false, true)) {
            return;
        }
        try {
            SshResourceUtils.closeQuietly(client);
            SshResourceUtils.closeQuietly(persistentShell);
        } finally {
            onClose.run();
        }
    }
}
