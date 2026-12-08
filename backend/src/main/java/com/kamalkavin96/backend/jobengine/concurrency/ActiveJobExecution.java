package com.kamalkavin96.backend.jobengine.concurrency;

import java.time.Instant;

import com.kamalkavin96.backend.jobengine.dto.internal.JobExecutionClaim;

public record ActiveJobExecution(

        JobExecutionClaim claim,

        Thread executionThread,

        Instant registeredAt

) {

    public String jobId() {
        return claim.jobId();
    }

    public String provider() {
        return claim.provider();
    }

    public String stepName() {
        return claim.stepName();
    }

    public boolean isDeadlineExceeded() {

        return Instant.now().isAfter(
                claim.deadline()
        );
    }

    public void interrupt() {

        executionThread.interrupt();
    }
}