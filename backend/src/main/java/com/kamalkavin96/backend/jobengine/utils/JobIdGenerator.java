package com.kamalkavin96.backend.jobengine.utils;

import java.util.UUID;

public final class JobIdGenerator {

    private JobIdGenerator() {
    }

    public static String generateJobId() {
        return generate("job_");
    }

    public static String generateEventId() {
        return generate("evt_");
    }

    public static String generateCorrelationId() {
        return generate("cor_");
    }

    public static String generateProcessorId() {
        return generate("prc_");
    }

    private static String generate(String prefix) {
        return prefix + UUID.randomUUID()
                .toString()
                .replace("-", "");
    }
}