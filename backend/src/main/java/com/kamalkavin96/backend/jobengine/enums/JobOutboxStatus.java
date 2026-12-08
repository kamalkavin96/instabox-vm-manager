package com.kamalkavin96.backend.jobengine.enums;

public enum JobOutboxStatus {

    PENDING,
    PUBLISHING,
    PUBLISHED,
    RETRY_SCHEDULED,
    FAILED
}