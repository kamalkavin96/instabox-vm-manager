package com.kamalkavin96.backend.jobengine.exception;

import lombok.Getter;

import java.time.Duration;

@Getter
public class RetryableJobException extends JobEngineException {

    private final Duration retryAfter;

    public RetryableJobException(String message) {

        this("RETRYABLE_JOB_ERROR", message, null, null);
    }

    public RetryableJobException(
            String message,
            Duration retryAfter) {

        this(
                "RETRYABLE_JOB_ERROR",
                message,
                retryAfter,
                null);
    }

    public RetryableJobException(
            String errorCode,
            String message,
            Duration retryAfter,
            Throwable cause) {

        super(errorCode, message, cause);

        this.retryAfter = retryAfter;
    }
}