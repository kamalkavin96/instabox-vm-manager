package com.kamalkavin96.backend.jobengine.enums;

public enum JobStepStatus {

    PENDING,
    RUNNING,
    WAITING,
    RETRY_SCHEDULED,
    COMPLETED,
    FAILED,
    SKIPPED,
    CANCELLED,
    RECOVERY_REQUIRED;


    public boolean isSuccessful() {
        return this == COMPLETED || this == SKIPPED;
    }
}