package com.kamalkavin96.backend.aiven.dto.request;

public record AivenResourceCreateRequest(String name, Integer partitions, Integer replication,
                                         Integer retentionHours, String cleanupPolicy) {}
