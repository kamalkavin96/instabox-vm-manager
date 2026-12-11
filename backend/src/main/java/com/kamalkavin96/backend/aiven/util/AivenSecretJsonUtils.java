package com.kamalkavin96.backend.aiven.util;

import java.util.Locale;
import java.util.Set;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.JsonNodeFactory;
import tools.jackson.databind.node.ObjectNode;

public final class AivenSecretJsonUtils {

    private static final Set<String> SECRET_FIELDS = Set.of(
            "password",
            "passwd",
            "secret",
            "token",
            "apikey",
            "accesskey",
            "privatekey",
            "clientsecret",
            "credential",
            "authorization",
            "serviceuri",
            "connectioninfo",
            "serviceuriparams",
            "connectionstring",
            "sasljaasconfig");

    private AivenSecretJsonUtils() {
    }

    public static JsonNode sanitize(JsonNode source) {

        if (source == null || source.isNull()) {
            return null;
        }

        if (source.isObject()) {

            ObjectNode result = JsonNodeFactory.instance.objectNode();

            source.properties().forEach(entry -> {

                if (!isSecretField(entry.getKey())) {

                    JsonNode value = sanitize(entry.getValue());

                    result.set(
                            entry.getKey(),
                            value == null
                                    ? JsonNodeFactory.instance.nullNode()
                                    : value);
                }
            });

            return result;
        }

        if (source.isArray()) {

            ArrayNode result = JsonNodeFactory.instance.arrayNode();

            for (JsonNode item : source) {

                JsonNode value = sanitize(item);

                result.add(
                        value == null
                                ? JsonNodeFactory.instance.nullNode()
                                : value);
            }

            return result;
        }

        if (source.isTextual()) {

            String value = source.asText();

            if (value.contains("PRIVATE KEY-----")
                    || value.contains("://")
                    || value.toLowerCase(Locale.ROOT)
                            .contains("password=")) {

                return JsonNodeFactory.instance
                        .textNode("[REDACTED]");
            }
        }

        return source.deepCopy();
    }

    private static boolean isSecretField(String fieldName) {

        String normalized = fieldName
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]", "");

        return SECRET_FIELDS.stream()
                .anyMatch(normalized::contains);
    }
}