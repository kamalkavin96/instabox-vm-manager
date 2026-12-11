package com.kamalkavin96.backend.aiven.constant;

import java.util.Locale;

public final class AivenServiceType {

    public static final String POSTGRESQL = "pg";
    public static final String MYSQL = "mysql";
    public static final String KAFKA = "kafka";
    public static final String OPENSEARCH = "opensearch";
    public static final String VALKEY = "valkey";
    public static final String REDIS = "redis";

    private AivenServiceType() {
    }

    public static String normalize(String serviceType) {
        if (serviceType == null) {
            return "";
        }
        return serviceType.trim().toLowerCase(Locale.ROOT);
    }

    public static boolean isValkey(String serviceType) {
        String type = normalize(serviceType);
        return VALKEY.equals(type) || REDIS.equals(type);
    }

    public static boolean isSupported(String serviceType) {
        return switch (normalize(serviceType)) {

            case POSTGRESQL,
                    MYSQL,
                    KAFKA,
                    OPENSEARCH,
                    VALKEY,
                    REDIS ->
                true;

            default -> false;
        };
    }
}