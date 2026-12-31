package com.kamalkavin96.backend.aiven.dto.response;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

// No encrypted or decrypted credential values in this metadata DTO.
public record AivenConnectionDetailsResponse(
        UUID serviceId,
        String serviceType,
        Instant syncedAt,
        boolean connectionDetailsAvailable,
        List<Section> sections
) {
    public record Section(String title, List<Field> fields) {}
    public record Field(String key, String label, String value, boolean sensitive, boolean available) {}
}
