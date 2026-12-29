package com.kamalkavin96.schedular.application.service;

import com.kamalkavin96.schedular.application.repository.ApplicationHeartbeatRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

@Service
public class JobSchedulerHeartbeatService {
    private static final Logger log = LoggerFactory.getLogger(JobSchedulerHeartbeatService.class);
    private final ApplicationHeartbeatRepository repository;

    public JobSchedulerHeartbeatService(ApplicationHeartbeatRepository repository) {
        this.repository = repository;
    }

    // Run immediately after scheduling starts, then every minute.
    // Independent of provider-job enable/disable state.
    @Scheduled(fixedRate = 60_000)
    public void heartbeat() {
        try {
            repository.recordJobSchedulerHeartbeat();
        } catch (RuntimeException error) {
            // Let the existing timestamp become stale; retry at the next scheduled tick.
            log.warn("Job scheduler heartbeat write failed: {}", error.getClass().getSimpleName());
        }
    }
}
