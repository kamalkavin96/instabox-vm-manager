package com.kamalkavin96.backend.aiven.policy.kafka;

import com.kamalkavin96.backend.aiven.dto.client.kafka.request.AivenKafkaConfigUpdateRequest;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.Set;

@Component
@RequiredArgsConstructor
public class AivenKafkaConfigPolicy {

    private final ObjectMapper objectMapper;

    private static final Set<String> APPROVED_PROPERTIES =
            Set.of(
                    "auto_create_topics_enable",
                    "message_max_bytes",
                    "log_retention_hours",
                    "log_retention_ms",
                    "log_retention_bytes"
            );

    private static final Set<String> RETENTION_PROPERTIES =
            Set.of(
                    "log_retention_hours",
                    "log_retention_ms",
                    "log_retention_bytes"
            );

    @Value("${aiven.kafka.configuration.mutations-enabled:false}")
    private boolean mutationsEnabled;

    @Value("${aiven.kafka.configuration.retention-mutations-enabled:false}")
    private boolean retentionMutationsEnabled;

    /**
     * Validate an approved Kafka configuration request.
     */
    public void validate(
            AivenKafkaConfigUpdateRequest request,
            JsonNode schema) {

        if (request == null
                || request.userConfig() == null
                || !request.userConfig().isObject()) {

            throw badRequest(
                    "Kafka user_config must be an object"
            );
        }

        JsonNode userConfig = request.userConfig();

        if (userConfig.size() != 1
                || !userConfig.has("kafka")) {

            throw badRequest(
                    "Only Kafka broker configuration is supported"
            );
        }

        JsonNode kafka = userConfig.path("kafka");

        if (!kafka.isObject() || kafka.isEmpty()) {

            throw badRequest(
                    "Kafka configuration cannot be empty"
            );
        }

        if (kafka.has("log_retention_hours")
                && kafka.has("log_retention_ms")) {

            throw badRequest(
                    "Specify only one time-based retention property"
            );
        }

        JsonNode properties = schema

                .path("properties")

                .path("kafka")

                .path("properties");

        if (!properties.isObject()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unsupported Kafka configuration schema"
            );
        }

        for (var entry : kafka.properties()) {

            String name = entry.getKey();

            JsonNode value = entry.getValue();

            if (!APPROVED_PROPERTIES.contains(name)) {

                throw badRequest(
                        "Unsupported Kafka property: " + name
                );
            }

            JsonNode propertySchema = properties.path(name);

            if (!propertySchema.isObject()) {

                throw badRequest(
                        "Property unavailable in Aiven schema: " + name
                );
            }

            if (propertySchema.path("readOnly").asBoolean(false)) {

                throw badRequest(
                        "Kafka property is read-only: " + name
                );
            }

            validateValue(
                    name,
                    value,
                    propertySchema
            );
        }
    }

    /**
     * Validate mutation protection settings.
     */
    public void requireMutationAllowed(
            AivenKafkaConfigUpdateRequest request) {

        if (!mutationsEnabled) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Kafka configuration mutations are disabled"
            );
        }

        JsonNode kafka = request.userConfig().path("kafka");

        for (String name : RETENTION_PROPERTIES) {

            if (kafka.has(name)
                    && !retentionMutationsEnabled) {

                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Kafka retention mutations are disabled"
                );
            }
        }
    }

    /**
     * Retain only approved non-secret configuration values.
     */
    public JsonNode sanitizeConfiguration(
            JsonNode userConfig) {

        var result = objectMapper.createObjectNode();

        var kafkaResult = result.putObject("kafka");

        if (userConfig == null) {

            return result;
        }

        JsonNode kafka = userConfig.path("kafka");

        for (String name : APPROVED_PROPERTIES) {

            JsonNode value = kafka.get(name);

            if (value == null || value.isNull()) {

                continue;
            }

            if ("auto_create_topics_enable".equals(name)) {

                if (value.isBoolean()) {

                    kafkaResult.set(name, value);
                }

            } else if (value.isIntegralNumber()
                    && value.canConvertToLong()) {

                kafkaResult.set(name, value);
            }
        }

        return result;
    }

    /**
     * Retain only supported schema metadata.
     */
    public JsonNode sanitizeSchema(JsonNode schema) {

        var result = objectMapper.createObjectNode();

        result.put("type", "object");

        var properties = result.putObject("properties");

        var kafka = properties.putObject("kafka");

        kafka.put("type", "object");

        var kafkaProperties = kafka.putObject("properties");

        JsonNode source = schema

                .path("properties")

                .path("kafka")

                .path("properties");

        for (String name : APPROVED_PROPERTIES) {

            JsonNode property = source.get(name);

            if (property == null || !property.isObject()) {

                continue;
            }

            var target = kafkaProperties.putObject(name);

            for (String key : Set.of(
                    "type",
                    "minimum",
                    "maximum",
                    "default",
                    "readOnly"
            )) {

                JsonNode value = property.get(key);

                if (value != null
                        && (value.isNumber()
                        || value.isBoolean()
                        || ("type".equals(key) && value.isTextual())
                        || value.isNull())) {

                    target.set(key, value);
                }
            }
        }

        return result;
    }

    private void validateValue(
            String name,
            JsonNode value,
            JsonNode schema) {

        if (value == null || value.isNull()) {

            throw badRequest(
                    "Null values are not supported: " + name
            );
        }

        String type = schema.path("type").asText();

        if ("auto_create_topics_enable".equals(name)) {

            if (!"boolean".equals(type)
                    || !value.isBoolean()) {

                throw badRequest(
                        "Expected boolean value: " + name
                );
            }

        } else {

            if (!"integer".equals(type)
                    || !value.isIntegralNumber()
                    || !value.canConvertToLong()) {

                throw badRequest(
                        "Expected integer value: " + name
                );
            }

            long number = value.longValue();

            validateNumericRange(
                    name,
                    number,
                    schema
            );

            validateLocalRestrictions(
                    name,
                    number
            );
        }

        JsonNode allowedValues = schema.path("enum");

        if (allowedValues.isArray()) {

            boolean matched = false;

            for (JsonNode allowed : allowedValues) {

                if (allowed.equals(value)) {

                    matched = true;

                    break;
                }
            }

            if (!matched) {

                throw badRequest(
                        "Value is not allowed: " + name
                );
            }
        }
    }

    private void validateNumericRange(
            String name,
            long number,
            JsonNode schema) {

        var value = java.math.BigDecimal.valueOf(number);

        JsonNode minimum = schema.get("minimum");

        JsonNode maximum = schema.get("maximum");

        if (minimum != null
                && minimum.isNumber()
                && value.compareTo(minimum.decimalValue()) < 0) {

            throw badRequest(
                    "Value below minimum: " + name
            );
        }

        if (maximum != null
                && maximum.isNumber()
                && value.compareTo(maximum.decimalValue()) > 0) {

            throw badRequest(
                    "Value above maximum: " + name
            );
        }
    }

    private void validateLocalRestrictions(
            String name,
            long value) {

        switch (name) {

            case "message_max_bytes" -> {

                if (value <= 0) {

                    throw badRequest(
                            "Maximum message size must be positive"
                    );
                }
            }

            case "log_retention_hours" -> {

                if (value < 1) {

                    throw badRequest(
                            "Retention hours must be positive"
                    );
                }
            }

            case "log_retention_ms" -> {

                if (value < 60_000) {

                    throw badRequest(
                            "Retention must be at least 60000 milliseconds"
                    );
                }
            }

            case "log_retention_bytes" -> {

                if (value <= 0) {

                    throw badRequest(
                            "Retention bytes must be positive"
                    );
                }
            }
        }
    }

    private ResponseStatusException badRequest(
            String message) {

        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                message
        );
    }
}