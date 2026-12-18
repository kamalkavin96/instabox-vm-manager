package com.kamalkavin96.backend.mongodb.atlas.common.util;

import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasKeyValueResponse;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class AtlasKeyValueUtils {

    private AtlasKeyValueUtils() {
    }

    public static Map<String, String> toMap(
            List<AtlasKeyValueResponse> entries
    ) {
        if (entries == null) {
            return null;
        }

        Map<String, String> result = new LinkedHashMap<>();

        for (AtlasKeyValueResponse entry : entries) {
            if (entry == null
                    || entry.key() == null
                    || entry.value() == null) {
                continue;
            }

            result.put(entry.key(), entry.value());
        }

        return result;
    }
}