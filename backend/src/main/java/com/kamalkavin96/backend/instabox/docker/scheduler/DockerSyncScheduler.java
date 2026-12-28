package com.kamalkavin96.backend.instabox.docker.scheduler;

/**
 * Former periodic fleet sync. Intentionally not a Spring bean.
 * Inventory refresh is exclusively triggered by explicit API requests and
 * post-mutation synchronization. Legacy scheduler settings have no effect.
 */
@Deprecated(forRemoval = true)
public final class DockerSyncScheduler {
    private DockerSyncScheduler() {}
}
