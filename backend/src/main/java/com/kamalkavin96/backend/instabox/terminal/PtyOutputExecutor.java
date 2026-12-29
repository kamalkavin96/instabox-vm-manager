package com.kamalkavin96.backend.instabox.terminal;

import com.kamalkavin96.backend.security.config.HardeningProperties;
import org.springframework.stereotype.Component;

import java.util.concurrent.SynchronousQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

/**
 * PTY4J uses native blocking terminal reads. A virtual thread can hold its
 * carrier for the lifetime of an idle shell. Give every live reader an
 * independent platform thread instead, bounded by the authenticated socket
 * capacity. A saturated pool rejects immediately, rather than silently
 * leaving a WebSocket open with no reader.
 */
@Component
public final class PtyOutputExecutor {
    private final ThreadPoolExecutor readers;

    public PtyOutputExecutor(HardeningProperties hardening) {
        readers = createReaderPool(hardening.maxSockets);
    }

    static ThreadPoolExecutor createReaderPool(int capacity) {
        if (capacity < 1) throw new IllegalArgumentException("PTY reader capacity must be positive");
        return new ThreadPoolExecutor(
                0, capacity, 60, TimeUnit.SECONDS,
                new SynchronousQueue<>(),
                Thread.ofPlatform().name("instabox-pty-output-", 0)
                        .daemon(true).inheritInheritableThreadLocals(false).factory(),
                new ThreadPoolExecutor.AbortPolicy());
    }

    public void submit(Runnable reader) {
        readers.execute(reader);
    }

    public int activeReaders() {
        return readers.getActiveCount();
    }

    public void shutdownNow() {
        readers.shutdownNow();
    }
}
