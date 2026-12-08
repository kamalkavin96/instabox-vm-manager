package com.kamalkavin96.backend.jobengine.enums;

public enum JobStepOutcome {

    SUCCESS,
    WAITING,
    RETRY,
    FAILURE,
    SKIPPED,
    RECOVERY_REQUIRED
}