package com.kamalkavin96.backend.jobengine.core;

import lombok.Builder;

import java.time.Instant;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

@Builder
public record JobContext(

        String jobId,

        String jobType,

        int jobVersion,

        String provider,

        String accountId,

        String resourceId,

        String resourceName,

        String stepName,

        int attemptNumber,

        String processorId,

        long fencingToken,

        String idempotencyKey,

        String externalOperationId,

        boolean recovering,

        Instant deadline,

        Map<String, Object> input,

        Map<String, Object> state,

        Map<String, Object> previousStepOutput,

        JobLogger logger

) {

    public JobContext {

        Objects.requireNonNull(jobId);
        Objects.requireNonNull(jobType);
        Objects.requireNonNull(stepName);
        Objects.requireNonNull(logger);

        input = immutableCopy(input);
        state = immutableCopy(state);
        previousStepOutput = immutableCopy(previousStepOutput);
    }

    private static Map<String, Object> immutableCopy(
            Map<String, Object> source) {

        if (source == null) {
            return Map.of();
        }

        return Collections.unmodifiableMap(
                new HashMap<>(source));
    }

    public Optional<Object> findInput(String key) {

        return Optional.ofNullable(input.get(key));
    }

    public Optional<Object> findState(String key) {

        return Optional.ofNullable(state.get(key));
    }

    public String getInputString(String key) {

        Object value = input.get(key);

        return value == null
                ? null
                : value.toString();
    }

    public String getStateString(String key) {

        Object value = state.get(key);

        return value == null
                ? null
                : value.toString();
    }

    public String requireInputString(String key) {

        String value = getInputString(key);

        if (value == null || value.isBlank()) {

            throw new IllegalArgumentException(
                    "Required job input missing: " + key);
        }

        return value;
    }

    public String requireStateString(String key) {

        String value = getStateString(key);

        if (value == null || value.isBlank()) {

            throw new IllegalStateException(
                    "Required job state missing: " + key);
        }

        return value;
    }

    public boolean getInputBoolean(
            String key,
            boolean defaultValue) {

        Object value = input.get(key);

        if (value == null) {
            return defaultValue;
        }

        if (value instanceof Boolean bool) {
            return bool;
        }

        if ("true".equalsIgnoreCase(value.toString())) {
            return true;
        }

        if ("false".equalsIgnoreCase(value.toString())) {
            return false;
        }

        throw new IllegalArgumentException(
                "Invalid boolean input: " + key);
    }

    public int getInputInt(
            String key,
            int defaultValue) {

        Object value = input.get(key);

        if (value == null) {
            return defaultValue;
        }

        return Integer.parseInt(value.toString());
    }

    public boolean isDeadlineExceeded() {

        return deadline != null
                && !Instant.now().isBefore(deadline);
    }
}