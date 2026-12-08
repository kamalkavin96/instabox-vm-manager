package com.kamalkavin96.backend.jobengine.enums;

public enum JobStatus {

    QUEUED,
    RUNNING,
    WAITING,
    RETRY_SCHEDULED,
    PAUSE_REQUESTED,
    PAUSED,
    CANCEL_REQUESTED,
    CANCELLED,
    COMPLETED,
    FAILED,
    RECOVERY_REQUIRED;

    public boolean isTerminal() {
        return switch (this) {
            case COMPLETED, CANCELLED, FAILED -> true;
            default -> false;
        };
    }


    public boolean isExecutable() {
        return switch (this) {
            case QUEUED, WAITING, RETRY_SCHEDULED -> true;
            default -> false;
        };
    }
}