package com.kamalkavin96.backend.aiven.util;

import java.math.BigDecimal;

import tools.jackson.databind.JsonNode;

public final class AivenJsonUtils {

    private AivenJsonUtils() {
    }

    // =========================================================
    // GET NODE
    // =========================================================

    public static JsonNode node(
            JsonNode root,
            String... paths
    ) {

        JsonNode current = root;
        for (String path : paths) {

            if (current == null || current.isNull() || current.isMissingNode()) {
                return null;
            }

            current = current.get(path);
        }

        if (current == null || current.isNull() || current.isMissingNode()) {
            return null;
        }

        return current;
    }

    // =========================================================
    // STRING
    // =========================================================

    public static String text(
            JsonNode root,
            String... paths
    ) {
        JsonNode value = node(root, paths);
        return value != null && value.isTextual() ? value.asText() : null;
    }

    // =========================================================
    // INTEGER
    // =========================================================

    public static Integer integer(
            JsonNode root,
            String... paths
    ) {
        JsonNode value = node(root, paths);
        return value != null
                && value.isIntegralNumber()
                && value.canConvertToInt()
                ? value.intValue()
                : null;
    }

    // =========================================================
    // LONG
    // =========================================================

    public static Long longValue(
            JsonNode root,
            String... paths
    ) {
        JsonNode value = node(root, paths);
        return value != null
                && value.isIntegralNumber()
                && value.canConvertToLong()
                ? value.longValue()
                : null;
    }

    // =========================================================
    // BOOLEAN
    // =========================================================

    public static Boolean bool(
            JsonNode root,
            String... paths
    ) {

        JsonNode value = node(root, paths);
        return value != null && value.isBoolean()
                ? value.booleanValue()
                : null;
    }

    // =========================================================
    // DECIMAL
    // =========================================================

    public static BigDecimal decimal(
            JsonNode root,
            String... paths
    ) {

        JsonNode value = node(root, paths);
        return value != null && value.isNumber()
                ? value.decimalValue()
                : null;
    }
}