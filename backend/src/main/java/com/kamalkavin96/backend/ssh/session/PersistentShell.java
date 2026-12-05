package com.kamalkavin96.backend.ssh.session;

import com.kamalkavin96.backend.ssh.util.SshResourceUtils;

import net.schmizz.sshj.connection.channel.direct.Session;

import java.io.Closeable;
import java.io.IOException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;

public final class PersistentShell implements Closeable {

    private final SshSession transport;

    private final ReentrantLock executionLock =
            new ReentrantLock();

    private ShellChannel current;
    private long generation;
    private boolean closed;

    public PersistentShell(SshSession transport) {
        this.transport = transport;
    }

    public boolean acquire(long timeoutMs)
            throws InterruptedException {

        return executionLock.tryLock(
                timeoutMs,
                TimeUnit.MILLISECONDS
        );
    }

    public void release() {
        executionLock.unlock();
    }

    public synchronized long generation() {
        return generation;
    }

    public synchronized boolean isOpen() {

        return current != null
                && current.isOpen();
    }

    public ShellChannel getOrOpen(long expectedGeneration)
            throws IOException {

        synchronized (this) {

            validateGeneration(expectedGeneration);

            if (current != null && current.isOpen()) {
                return current;
            }
        }

        ShellChannel created = createChannel();
        ShellChannel previous;

        synchronized (this) {

            if (closed || generation != expectedGeneration) {

                SshResourceUtils.closeQuietly(created);

                throw new IOException(
                        "Shell initialization was cancelled"
                );
            }

            previous = current;
            current = created;
        }

        SshResourceUtils.closeQuietly(previous);

        return created;
    }

    private ShellChannel createChannel()
            throws IOException {

        if (!transport.config().shell().persistentShell()) {

            throw new IllegalStateException(
                    "Persistent shell is disabled"
            );
        }

        Session session = transport.openChannel();

        try {

            // No PTY for automation commands.
            // Interactive terminal channels should allocate a PTY.

            Session.Shell shell = session.startShell();

            return new ShellChannel(session, shell);

        } catch (IOException | RuntimeException exception) {

            SshResourceUtils.closeQuietly(session);
            throw exception;
        }
    }

    public void reset(long expectedGeneration) {

        ShellChannel previous;

        synchronized (this) {

            if (generation != expectedGeneration) {
                return;
            }

            generation++;
            previous = current;
            current = null;
        }

        SshResourceUtils.closeQuietly(previous);
    }

    public void reset() {
        reset(generation());
    }

    private void validateGeneration(long expected)
            throws IOException {

        if (closed || generation != expected) {

            throw new IOException(
                    "Persistent shell is no longer available"
            );
        }
    }

    @Override
    public void close() {

        ShellChannel previous;

        synchronized (this) {

            closed = true;
            generation++;

            previous = current;
            current = null;
        }

        SshResourceUtils.closeQuietly(previous);
    }
}