package com.kamalkavin96.backend.jobengine.concurrency;

import java.util.concurrent.atomic.AtomicBoolean;

public final class JobExecutionPermit implements AutoCloseable {

    private final String provider;

    private final Runnable releaseAction;

    private final AtomicBoolean released =
            new AtomicBoolean(false);

    public JobExecutionPermit(
            String provider,
            Runnable releaseAction
    ) {
        this.provider = provider;
        this.releaseAction = releaseAction;
    }

    public String getProvider() {
        return provider;
    }

    public boolean isReleased() {
        return released.get();
    }

    @Override
    public void close() {

        if (released.compareAndSet(false, true)) {
            releaseAction.run();
        }
    }
}