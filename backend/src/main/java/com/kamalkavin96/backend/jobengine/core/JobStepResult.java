package com.kamalkavin96.backend.jobengine.core;

import com.kamalkavin96.backend.jobengine.enums.JobStepOutcome;

import lombok.Builder;

import java.time.Duration;
import java.time.Instant;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

@Builder
public record JobStepResult(

        JobStepOutcome outcome,

        Map<String, Object> output,

        Map<String, Object> stateUpdates,

        String message,

        String errorCode,

        String externalOperationId,

        Instant nextExecutionAt

) {

    public JobStepResult {

        Objects.requireNonNull(outcome);

        output = immutableCopy(output);
        stateUpdates = immutableCopy(stateUpdates);

        if (outcome == JobStepOutcome.WAITING
                && nextExecutionAt == null) {

            throw new IllegalArgumentException(
                    "WAITING requires nextExecutionAt");
        }
    }

    private static Map<String, Object> immutableCopy(
            Map<String, Object> source) {

        if (source == null) {
            return Map.of();
        }

        return Collections.unmodifiableMap(
                new HashMap<>(source));
    }

    public static JobStepResult success() {

        return success(Map.of());
    }

    public static JobStepResult success(
            Map<String, Object> output) {

        return JobStepResult.builder()
                .outcome(JobStepOutcome.SUCCESS)
                .output(output)
                .message("Step completed successfully")
                .build();
    }

    public static JobStepResult success(
            Map<String, Object> output,
            Map<String, Object> stateUpdates) {

        return JobStepResult.builder()
                .outcome(JobStepOutcome.SUCCESS)
                .output(output)
                .stateUpdates(stateUpdates)
                .message("Step completed successfully")
                .build();
    }

    public static JobStepResult waiting(
            Duration delay,
            String message) {

        if (delay.isNegative() || delay.isZero()) {

            throw new IllegalArgumentException(
                    "Waiting delay must be positive");
        }

        return JobStepResult.builder()
                .outcome(JobStepOutcome.WAITING)
                .message(message)
                .nextExecutionAt(Instant.now().plus(delay))
                .build();
    }

    public static JobStepResult retry(String message) {

        return JobStepResult.builder()
                .outcome(JobStepOutcome.RETRY)
                .message(message)
                .build();
    }

    public static JobStepResult retry(
            Duration delay,
            String message) {

        if (delay.isNegative() || delay.isZero()) {

            throw new IllegalArgumentException(
                    "Retry delay must be positive");
        }

        return JobStepResult.builder()
                .outcome(JobStepOutcome.RETRY)
                .message(message)
                .nextExecutionAt(Instant.now().plus(delay))
                .build();
    }

    public static JobStepResult failure(
            String errorCode,
            String message) {

        return JobStepResult.builder()
                .outcome(JobStepOutcome.FAILURE)
                .errorCode(errorCode)
                .message(message)
                .build();
    }

    public static JobStepResult skipped(String message) {

        return JobStepResult.builder()
                .outcome(JobStepOutcome.SKIPPED)
                .message(message)
                .build();
    }

    public static JobStepResult recoveryRequired(
            String message) {

        return JobStepResult.builder()
                .outcome(JobStepOutcome.RECOVERY_REQUIRED)
                .errorCode("RECOVERY_REQUIRED")
                .message(message)
                .build();
    }
}