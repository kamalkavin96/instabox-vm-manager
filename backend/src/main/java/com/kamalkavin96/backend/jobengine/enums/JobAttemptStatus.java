package com.kamalkavin96.backend.jobengine.enums;

public enum JobAttemptStatus {

    RUNNING,
    COMPLETED,
    WAITING,
    FAILED,
    TIMED_OUT,
    INTERRUPTED,
    CANCELLED,
    RECOVERY_REQUIRED
}