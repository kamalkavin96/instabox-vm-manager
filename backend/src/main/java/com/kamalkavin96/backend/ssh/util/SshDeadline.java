package com.kamalkavin96.backend.ssh.util;

import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

public final class SshDeadline {

    private final long deadline;

    public SshDeadline(long timeoutMs) {
        deadline = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(timeoutMs);
    }

    public long remainingNanos() throws TimeoutException {
        long remaining = deadline - System.nanoTime();
        if (remaining <= 0) {
            throw new TimeoutException("SSH deadline exceeded");
        }
        return remaining;
    }

    public long remainingMillis() throws TimeoutException {
        return Math.max(1, TimeUnit.NANOSECONDS.toMillis(remainingNanos()));
    }
}