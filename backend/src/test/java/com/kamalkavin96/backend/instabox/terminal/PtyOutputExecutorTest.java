package com.kamalkavin96.backend.instabox.terminal;

import org.junit.jupiter.api.Test;

import java.util.concurrent.CountDownLatch;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.*;

class PtyOutputExecutorTest {
    @Test
    void all26LongLivedReadersStartBeforeAnyReaderFinishes() throws Exception {
        var pool = PtyOutputExecutor.createReaderPool(128);
        var started = new CountDownLatch(26);
        var release = new CountDownLatch(1);
        var platformReaders = new AtomicBoolean(true);
        try {
            for (int i = 0; i < 26; i++) {
                pool.execute(() -> {
                    Thread t = Thread.currentThread();
                    if (t.isVirtual() || !t.getName().startsWith("instabox-pty-output-")) {
                        platformReaders.set(false);
                    }
                    started.countDown();
                    try {
                        release.await();
                    } catch (InterruptedException interrupted) {
                        Thread.currentThread().interrupt();
                    }
                });
            }
            assertTrue(started.await(10, TimeUnit.SECONDS),
                    "All 26 readers must be scheduled concurrently, not queued behind live terminals");
            assertTrue(platformReaders.get(), "PTY reads must run on platform threads");
        } finally {
            release.countDown();
            pool.shutdownNow();
            assertTrue(pool.awaitTermination(10, TimeUnit.SECONDS));
        }
    }

    @Test
    void excessReadersAreRejectedRatherThanQueuedSilently() throws Exception {
        var pool = PtyOutputExecutor.createReaderPool(2);
        var started = new CountDownLatch(2);
        var release = new CountDownLatch(1);
        Runnable blockedReader = () -> {
            started.countDown();
            try {
                release.await();
            } catch (InterruptedException interrupted) {
                Thread.currentThread().interrupt();
            }
        };
        try {
            pool.execute(blockedReader);
            pool.execute(blockedReader);
            assertTrue(started.await(5, TimeUnit.SECONDS));
            assertThrows(RejectedExecutionException.class, () -> pool.execute(() -> {}));
            assertTrue(pool.getQueue().isEmpty());
        } finally {
            release.countDown();
            pool.shutdownNow();
            assertTrue(pool.awaitTermination(5, TimeUnit.SECONDS));
        }
    }
}
