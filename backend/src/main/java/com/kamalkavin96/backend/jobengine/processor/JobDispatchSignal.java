package com.kamalkavin96.backend.jobengine.processor;

import java.time.Instant;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.atomic.AtomicReference;

import org.springframework.stereotype.Component;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
public class JobDispatchSignal {

    private final AtomicBoolean dispatchRequested = new AtomicBoolean(false);

    private final AtomicLong totalSignals = new AtomicLong(0);

    private final AtomicReference<Instant> lastSignalAt = new AtomicReference<>();

    // *********************************************
    // Request Job Dispatch
    // *********************************************

    public void signal() {

        dispatchRequested.set(true);

        totalSignals.incrementAndGet();

        lastSignalAt.set(Instant.now());
    }

    public void signal(String jobId) {

        signal();

        log.debug(
                "Job dispatch requested: jobId={}",
                jobId);
    }

    // *********************************************
    // Consume Dispatch Signal
    // *********************************************

    public boolean consumeSignal() {

        return dispatchRequested.getAndSet(false);
    }

    // *********************************************
    // Monitoring
    // *********************************************

    public boolean isDispatchRequested() {

        return dispatchRequested.get();
    }

    public long getTotalSignals() {

        return totalSignals.get();
    }

    public Instant getLastSignalAt() {

        return lastSignalAt.get();
    }
}