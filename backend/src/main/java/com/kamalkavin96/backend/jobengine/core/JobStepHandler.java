package com.kamalkavin96.backend.jobengine.core;

@FunctionalInterface
public interface JobStepHandler {

    JobStepResult execute(
            JobContext context) throws Exception;

    default JobStepResult recover(
            JobContext context) throws Exception {

        return JobStepResult.recoveryRequired(
                "Automatic recovery is not implemented for step: "
                        + context.stepName());
    }
}