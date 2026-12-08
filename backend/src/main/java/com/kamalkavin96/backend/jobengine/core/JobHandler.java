package com.kamalkavin96.backend.jobengine.core;

public interface JobHandler {

    JobDefinition getDefinition();

    default String getJobType() {

        return getDefinition().jobType();
    }

    default int getVersion() {

        return getDefinition().version();
    }

    default void validateSubmission(
            JobSubmission submission) {

        // Optional provider-specific validation.
    }
}