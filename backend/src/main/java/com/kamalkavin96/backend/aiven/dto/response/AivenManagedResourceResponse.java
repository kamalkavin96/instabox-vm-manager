package com.kamalkavin96.backend.aiven.dto.response;

import java.util.Map;

public record AivenManagedResourceResponse(String name, boolean deletable, Map<String, String> details) {}
