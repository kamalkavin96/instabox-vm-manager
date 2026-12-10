package com.kamalkavin96.backend.aiven.dto.client.kafka.request;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import com.kamalkavin96.backend.aiven.dto.client.kafka.common.*;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record AivenKafkaTopicCreateRequest(

        @NotBlank @Size(max = 249) @Pattern(regexp = "[A-Za-z0-9._-]+") @JsonProperty("topic_name") String topicName,

        @NotNull @Min(1) @Max(1000000) Integer partitions,

        @NotNull @Positive Integer replication,

        @Valid AivenKafkaTopicConfig config,

        @Size(min = 1, max = 256) @JsonProperty("topic_description") String topicDescription,

        @Valid @Size(max = 25) List<@NotNull AivenKafkaTopicTag> tags

) {
}