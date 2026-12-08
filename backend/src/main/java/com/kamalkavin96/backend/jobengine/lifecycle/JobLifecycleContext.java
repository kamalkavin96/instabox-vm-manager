package com.kamalkavin96.backend.jobengine.lifecycle;

import java.time.Instant;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

import com.kamalkavin96.backend.jobengine.enums.JobStatus;

import lombok.Builder;

@Builder
public record JobLifecycleContext(

        String jobId,

        String jobType,

        int jobVersion,

        String provider,

        String accountId,

        String resourceId,

        String resourceName,

        String resourceLockKey,

        JobStatus previousStatus,

        JobStatus currentStatus,

        String currentStep,

        String errorCode,

        String errorMessage,

        Map<String, Object> input,

        Map<String, Object> state,

        Map<String, Object> output,

        Instant timestamp

) {

    public JobLifecycleContext {

        input = immutableCopy(input);

        state = immutableCopy(state);

        output = immutableCopy(output);

        timestamp = timestamp == null
                ? Instant.now()
                : timestamp;
    }

    public String getStateString(String key) {

        Object value = state.get(key);

        return value == null
                ? null
                : String.valueOf(value);
    }

    public boolean getStateBoolean(
            String key,
            boolean defaultValue) {

        Object value = state.get(key);

        return value instanceof Boolean bool
                ? bool
                : defaultValue;
    }

    public String getInputString(String key) {

        Object value = input.get(key);

        return value == null
                ? null
                : String.valueOf(value);
    }

    public boolean isCompleted() {

        return currentStatus == JobStatus.COMPLETED;
    }

    public boolean isFailed() {

        return currentStatus == JobStatus.FAILED;
    }

    public boolean isCancelled() {

        return currentStatus == JobStatus.CANCELLED;
    }

    public boolean isRecoveryRequired() {

        return currentStatus == JobStatus.RECOVERY_REQUIRED;
    }

    private static Map<String, Object> immutableCopy(
            Map<String, Object> source) {

        if (source == null || source.isEmpty()) {

            return Map.of();
        }

        return Collections.unmodifiableMap(
                new LinkedHashMap<>(source));
    }
}