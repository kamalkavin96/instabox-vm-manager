package com.kamalkavin96.backend.ssh.session;

import java.util.concurrent.atomic.AtomicBoolean;

/** A transport reference owned by one operation, safe to close more than once. */
public final class SshSessionLease implements AutoCloseable {
    private final SshSession session;
    private final Runnable release;
    private final AtomicBoolean closed = new AtomicBoolean();

    public SshSessionLease(SshSession session, Runnable release) {
        this.session = session;
        this.release = release;
    }

    public SshSession session() { return session; }

    @Override
    public void close() {
        if (closed.compareAndSet(false, true)) release.run();
    }
}
