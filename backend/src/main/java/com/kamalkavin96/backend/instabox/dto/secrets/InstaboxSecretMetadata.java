package com.kamalkavin96.backend.instabox.dto.secrets;

import java.util.List;

/** Explicit metadata-only response. No credential value or placeholder is stored or serialized. */
public record InstaboxSecretMetadata(String id, String orgId, String name, String delivery,
        List<String> hosts, Long version, Long size, String createdAt, String updatedAt) { }
