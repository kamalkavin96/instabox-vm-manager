package com.kamalkavin96.backend.jobengine.core;

import com.kamalkavin96.backend.jobengine.enums.JobExecutionType;

import lombok.Builder;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Builder
public record JobDefinition(

        String jobType,

        int version,

        String displayName,

        String description,

        String provider,

        String category,

        JobExecutionType executionType,

        boolean resourceLockRequired,

        boolean enabled,

        List<JobStepDefinition> steps

) {

    public JobDefinition {

        if (jobType == null
                || !jobType.matches(
                        "[a-z][a-z0-9]*(\\.[a-z][a-z0-9_-]*)+")
                || jobType.length() > 150) {

            throw new IllegalArgumentException(
                    "Invalid job type: " + jobType);
        }

        if (version < 1) {

            throw new IllegalArgumentException(
                    "Job version must be at least 1");
        }

        if (provider == null || provider.isBlank()) {

            throw new IllegalArgumentException(
                    "Provider is required");
        }

        displayName = displayName == null
                ? jobType
                : displayName;

        category = category == null
                ? "GENERAL"
                : category;

        executionType = executionType == null
                ? JobExecutionType.SEQUENTIAL
                : executionType;

        steps = steps == null
                ? List.of()
                : List.copyOf(steps);

        if (steps.isEmpty()) {

            throw new IllegalArgumentException(
                    "Job must contain at least one step");
        }

        if (executionType == JobExecutionType.SINGLE
                && steps.size() != 1) {

            throw new IllegalArgumentException(
                    "SINGLE job must contain exactly one step");
        }

        Set<String> stepNames = new HashSet<>();

        for (JobStepDefinition step : steps) {

            if (!stepNames.add(step.stepName())) {

                throw new IllegalArgumentException(
                        "Duplicate step name: "
                                + step.stepName());
            }
        }
    }

    public int totalSteps() {

        return steps.size();
    }

    public int totalProgressWeight() {

        return steps.stream()
                .mapToInt(JobStepDefinition::progressWeight)
                .sum();
    }

    public JobStepDefinition getStep(String stepName) {

        return steps.stream()

                .filter(step -> step.stepName().equals(stepName))

                .findFirst()

                .orElseThrow(() -> new IllegalArgumentException(
                        "Step not found: " + stepName));
    }

    public boolean isSupportedExecutionType() {

        return executionType == JobExecutionType.SINGLE
                || executionType == JobExecutionType.SEQUENTIAL;
    }
}