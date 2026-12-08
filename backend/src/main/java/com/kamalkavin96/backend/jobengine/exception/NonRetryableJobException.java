package com.kamalkavin96.backend.jobengine.exception;

public class NonRetryableJobException
        extends JobEngineException {

    public NonRetryableJobException(String message) {

        super("NON_RETRYABLE_JOB_ERROR", message);
    }

    public NonRetryableJobException(
            String errorCode,
            String message) {

        super(errorCode, message);
    }

    public NonRetryableJobException(
            String errorCode,
            String message,
            Throwable cause) {

        super(errorCode, message, cause);
    }
}