package com.kamalkavin96.backend.application.service;

import com.kamalkavin96.backend.application.api.JobSchedulerHeartbeatResponse;
import com.kamalkavin96.backend.application.entity.ApplicationHeartbeatEntity;
import com.kamalkavin96.backend.application.repository.ApplicationHeartbeatRepository;
import org.springframework.stereotype.Service;
import java.time.Instant;

@Service
public class ApplicationHeartbeatService {
    private final ApplicationHeartbeatRepository repository;

    public ApplicationHeartbeatService(ApplicationHeartbeatRepository repository) {
        this.repository = repository;
    }

    public JobSchedulerHeartbeatResponse getJobSchedulerHeartbeat() {
        Instant last = repository.findById("job-scheduler")
                .map(ApplicationHeartbeatEntity::getLastHeartbeatAt)
                .orElse(null);
        return statusAt(last, Instant.now());
    }

    static JobSchedulerHeartbeatResponse statusAt(Instant last, Instant now) {
        boolean healthy = last != null && !last.isBefore(now.minusSeconds(60));
        return new JobSchedulerHeartbeatResponse(
                healthy, last == null ? null : last.toString(), now.toString());
    }
}
