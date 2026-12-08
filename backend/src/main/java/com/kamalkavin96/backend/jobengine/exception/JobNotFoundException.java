package com.kamalkavin96.backend.jobengine.exception;

public class JobNotFoundException extends JobEngineException {

    public JobNotFoundException(String jobId) {

        super(
                "JOB_NOT_FOUND",
                "Job not found: " + jobId
        );
    }
}