package com.kamalkavin96.backend.jobengine.core;

import com.kamalkavin96.backend.jobengine.enums.JobRecoveryStrategy;

import lombok.Builder;

import java.time.Duration;
import java.util.Objects;

@Builder
public record JobStepDefinition(

        String stepName,

        String displayName,

        String description,

        int progressWeight,

        Duration timeout,

        Duration maxWaitingDuration,

        JobRetryPolicy retryPolicy,

        JobRecoveryStrategy recoveryStrategy,

        JobStepHandler handler

) {

    public JobStepDefinition {

        if (stepName == null
                || !stepName.matches("[A-Z][A-Z0-9_]{0,149}")) {

            throw new IllegalArgumentException(
                    "Invalid step name: " + stepName);
        }

        displayName = displayName == null
                ? stepName
                : displayName;

        if (progressWeight < 1) {
            progressWeight = 1;
        }

        timeout = timeout == null
                ? Duration.ofMinutes(2)
                : timeout;

        maxWaitingDuration = maxWaitingDuration == null
                ? Duration.ofMinutes(10)
                : maxWaitingDuration;

        retryPolicy = retryPolicy == null
                ? JobRetryPolicy.defaults()
                : retryPolicy;

        recoveryStrategy = recoveryStrategy == null
                ? JobRecoveryStrategy.MANUAL
                : recoveryStrategy;

        Objects.requireNonNull(
                handler,
                "Step handler is required");

        if (timeout.isNegative() || timeout.isZero()) {

            throw new IllegalArgumentException(
                    "Step timeout must be positive");
        }

        if (maxWaitingDuration.isNegative()
                || maxWaitingDuration.isZero()) {

            throw new IllegalArgumentException(
                    "Maximum waiting duration must be positive");
        }
    }

    public static JobStepDefinition of(
            String stepName,
            JobStepHandler handler) {

        return JobStepDefinition.builder()
                .stepName(stepName)
                .handler(handler)
                .build();
    }
}