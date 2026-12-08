package com.kamalkavin96.backend.jobengine.utils;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Collection;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.Map;
import java.util.TreeMap;

import com.kamalkavin96.backend.jobengine.core.JobDefinition;
import com.kamalkavin96.backend.jobengine.core.JobSubmission;
import com.kamalkavin96.backend.jobengine.exception.JobEngineException;

import tools.jackson.databind.ObjectMapper;

public final class JobPayloadUtils {

    private JobPayloadUtils() {
    }

    public static Map<String, Object> mutableCopy(
            Map<String, Object> source) {
        return source == null
                ? new HashMap<>()
                : new HashMap<>(source);
    }

    public static Map<String, Object> merge(
            Map<String, Object> existing,
            Map<String, Object> updates) {

        Map<String, Object> result = mutableCopy(existing);

        if (updates != null) {
            result.putAll(updates);
        }

        return result;
    }

    public static String generateSubmissionScope(
            ObjectMapper objectMapper,
            JobSubmission submission,
            JobDefinition definition) {

        Map<String, Object> scope = new HashMap<>();

        scope.put("createdBy", submission.createdBy());
        scope.put("provider", definition.provider());
        scope.put("accountId", submission.accountId());
        scope.put("jobType", definition.jobType());

        return hashPayload(objectMapper, scope);
    }

    public static String generateSubmissionHash(
            ObjectMapper objectMapper,
            JobSubmission submission,
            JobDefinition definition) {

        Map<String, Object> payload = new HashMap<>();

        payload.put("jobType", definition.jobType());
        payload.put("jobVersion", definition.version());
        payload.put("provider", definition.provider());
        payload.put("accountId", submission.accountId());
        payload.put("resourceId", submission.resourceId());
        payload.put("resourceName", submission.resourceName());
        payload.put("resourceLockKey", submission.resourceLockKey());
        payload.put("parentJobId", submission.parentJobId());
        payload.put("jobName", submission.jobName());
        payload.put("description", submission.description());
        payload.put("priority", submission.priority().name());

        payload.put(
                "scheduledAt",
                submission.scheduledAt() == null
                        ? null
                        : submission.scheduledAt().toString());

        payload.put("input", submission.input());

        return hashPayload(objectMapper, payload);
    }

    public static String hashPayload(
            ObjectMapper objectMapper,
            Object payload) {

        try {

            String json = objectMapper.writeValueAsString(
                    normalize(payload));

            return sha256(json);

        } catch (Exception exception) {

            throw new JobEngineException(
                    "PAYLOAD_HASH_FAILED",
                    "Unable to generate job payload hash",
                    exception);
        }
    }

    public static String sha256(String value) {

        try {

            MessageDigest digest = MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                    value.getBytes(StandardCharsets.UTF_8));

            return HexFormat.of().formatHex(hash);

        } catch (NoSuchAlgorithmException exception) {

            throw new IllegalStateException(
                    "SHA-256 is not available",
                    exception);
        }
    }

    private static Object normalize(Object value) {

        if (value instanceof Map<?, ?> map) {

            Map<String, Object> normalized = new TreeMap<>();

            map.forEach((key, item) -> normalized.put(
                    String.valueOf(key),
                    normalize(item)));

            return normalized;
        }

        if (value instanceof Collection<?> collection) {

            return collection.stream()
                    .map(JobPayloadUtils::normalize)
                    .toList();
        }

        return value;
    }
}