package com.kamalkavin96.backend.aiven.dto.client.kafka.common;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record AivenKafkaTopicConfig(

        @Pattern(regexp = "delete|compact|compact,delete") @JsonProperty("cleanup_policy") String cleanupPolicy,

        @Min(-1) @JsonProperty("retention_ms") Long retentionMs,

        @Min(-1) @JsonProperty("retention_bytes") Long retentionBytes,

        @Positive @JsonProperty("min_insync_replicas") Integer minInsyncReplicas,

        @Pattern(regexp = "producer|uncompressed|gzip|snappy|lz4|zstd") @JsonProperty("compression_type") String compressionType,

        @Positive @JsonProperty("max_message_bytes") Integer maxMessageBytes,

        @Positive @JsonProperty("segment_bytes") Long segmentBytes,

        @Positive @JsonProperty("segment_ms") Long segmentMs

) {

    public boolean isEmpty() {

        return cleanupPolicy == null
                && retentionMs == null
                && retentionBytes == null
                && minInsyncReplicas == null
                && compressionType == null
                && maxMessageBytes == null
                && segmentBytes == null
                && segmentMs == null;
    }
}