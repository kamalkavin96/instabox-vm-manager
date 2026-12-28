package com.kamalkavin96.backend.ssh.executor;

import com.kamalkavin96.backend.ssh.properties.SshManagerProperties;

import org.springframework.stereotype.Component;

import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;

@Component
public class SshTaskExecutor {
    private final ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor();
    private final Semaphore connectionPermits;
    private final Semaphore commandPermits;
    private final SshManagerProperties properties;
    private final AtomicBoolean accepting = new AtomicBoolean(true);

    public SshTaskExecutor(SshManagerProperties properties) {
        this.properties = properties;
        this.connectionPermits = new Semaphore(properties.getMaxConcurrentConnects(), true);
        this.commandPermits = new Semaphore(properties.getMaxConcurrentCommands(), true);
    }

    public <T> Future<T> submit(Callable<T> task) {
        ensureAccepting();
        return executor.submit(task);
    }

    public Future<?> submit(Runnable task) {
        ensureAccepting();
        return executor.submit(task);
    }

    public boolean tryAcquireConnection() {
        return accepting.get() && connectionPermits.tryAcquire();
    }

    public boolean acquireConnection() throws InterruptedException {
        return accepting.get() && connectionPermits.tryAcquire(
                properties.getCommand().getQueueTimeoutMs(), TimeUnit.MILLISECONDS);
    }

    public void releaseConnection() {
        connectionPermits.release();
    }

    public boolean acquireCommand() throws InterruptedException {
        return accepting.get()
                && commandPermits.tryAcquire(properties.getCommand().getQueueTimeoutMs(), TimeUnit.MILLISECONDS);
    }

    public void releaseCommand() {
        commandPermits.release();
    }

    public void stopAccepting() {
        accepting.set(false);
    }

    public void shutdown() {
        stopAccepting();
        executor.shutdown();
        try {
            if (!executor.awaitTermination(properties.getShutdown().getTimeoutMs(), TimeUnit.MILLISECONDS)) {
                executor.shutdownNow();
            }
        } catch (InterruptedException exception) {
            executor.shutdownNow();
            Thread.currentThread().interrupt();
        }
    }

    private void ensureAccepting() {
        if (!accepting.get()) {
            throw new RejectedExecutionException("SSH executor is shutting down");
        }
    }
}
