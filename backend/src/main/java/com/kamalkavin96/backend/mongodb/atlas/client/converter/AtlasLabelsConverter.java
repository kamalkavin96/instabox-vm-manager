package com.kamalkavin96.backend.mongodb.atlas.client.converter;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.util.StdConverter;

import java.util.LinkedHashMap;
import java.util.Map;

public class AtlasLabelsConverter
        extends StdConverter<JsonNode, Map<String, String>> {

    @Override
    public Map<String, String> convert(JsonNode source) {
        if (source == null || source.isNull() || source.isMissingNode()) {
            return null;
        }

        Map<String, String> labels = new LinkedHashMap<>();

        if (source.isArray()) {
            for (JsonNode item : source) {
                if (!item.isObject()) {
                    throw new IllegalArgumentException(
                            "Atlas label must be a key-value object");
                }

                JsonNode key = item.get("key");
                JsonNode value = item.get("value");

                if (key == null || !key.isString()) {
                    throw new IllegalArgumentException(
                            "Atlas label key must be a string");
                }

                labels.put(key.stringValue(), readValue(value));
            }

            return labels;
        }

        if (source.isObject()) {
            source.properties().forEach(entry -> labels.put(
                    entry.getKey(),
                    readValue(entry.getValue())));

            return labels;
        }

        throw new IllegalArgumentException(
                "Atlas labels must be an array or an object");
    }

    private String readValue(JsonNode value) {
        if (value == null || value.isNull()) {
            return null;
        }

        if (!value.isString()) {
            throw new IllegalArgumentException(
                    "Atlas label value must be a string");
        }

        return value.stringValue();
    }
}