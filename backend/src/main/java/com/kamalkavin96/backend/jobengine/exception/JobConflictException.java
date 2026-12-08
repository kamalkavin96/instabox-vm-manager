package com.kamalkavin96.backend.jobengine.exception;

public class JobConflictException extends JobEngineException {

    public JobConflictException(String message) {

        super("JOB_CONFLICT", message);
    }
}