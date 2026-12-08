package com.kamalkavin96.backend.jobengine.exception;

public class JobHandlerNotFoundException
        extends JobEngineException {

    public JobHandlerNotFoundException(
            String jobType,
            int version) {

        super(
                "JOB_HANDLER_NOT_FOUND",
                "Job handler not found: "
                        + jobType + ":" + version);
    }
}