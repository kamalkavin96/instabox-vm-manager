package com.kamalkavin96.backend.ssh.sftp;

import net.schmizz.sshj.sftp.SFTPClient;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Consumer;

/** Exclusive, one-operation lease. Never closes a shared SSH transport. */
public final class SftpChannelLease implements AutoCloseable {
    private final SFTPClient client;
    private final Consumer<Boolean> release;
    private final AtomicBoolean closed = new AtomicBoolean();
    private boolean reusable;

    public SftpChannelLease(SFTPClient client, Consumer<Boolean> release) {
        this.client = client;
        this.release = release;
    }

    public SFTPClient client() {
        if (closed.get()) throw new IllegalStateException("SFTP lease closed");
        return client;
    }

    /** Only after every remote handle and pending request was completed. */
    public void markSuccessful() {
        if (closed.get()) throw new IllegalStateException("SFTP lease closed");
        reusable = true;
    }

    @Override
    public void close() {
        if (closed.compareAndSet(false, true)) release.accept(reusable);
    }
}
