package com.kamalkavin96.backend.jobengine.sse;

import java.time.Instant;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.atomic.AtomicBoolean;

import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.kamalkavin96.backend.jobengine.dto.internal.JobSseEvent;
import com.kamalkavin96.backend.jobengine.dto.internal.JobSseSubscription;

import lombok.Getter;

@Getter
public final class JobSseConnection {

    private final String connectionId;

    private final SseEmitter emitter;

    private final JobSseSubscription subscription;

    private final Instant connectedAt;

    private final BlockingQueue<JobSseEvent> pendingEvents;

    private final AtomicBoolean closed =
            new AtomicBoolean(false);

    private final AtomicBoolean writing =
            new AtomicBoolean(false);

    public JobSseConnection(

            String connectionId,

            SseEmitter emitter,

            JobSseSubscription subscription,

            int queueCapacity) {

        this.connectionId = connectionId;

        this.emitter = emitter;

        this.subscription = subscription;

        this.connectedAt = Instant.now();

        this.pendingEvents =
                new ArrayBlockingQueue<>(queueCapacity);
    }

    public boolean offer(JobSseEvent event) {

        if (closed.get()) {
            return false;
        }

        return pendingEvents.offer(event);
    }

    public JobSseEvent poll() {

        return pendingEvents.poll();
    }

    public boolean hasPendingEvents() {

        return !pendingEvents.isEmpty();
    }

    public boolean tryStartWriting() {

        return !closed.get()
                && writing.compareAndSet(false, true);
    }

    public void finishWriting() {

        writing.set(false);
    }

    public boolean markClosed() {

        return closed.compareAndSet(false, true);
    }

    public boolean isClosed() {

        return closed.get();
    }

    public void clearPendingEvents() {

        pendingEvents.clear();
    }
}