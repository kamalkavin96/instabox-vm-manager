package com.kamalkavin96.backend.huggingface.dto.response.space;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import tools.jackson.databind.JsonNode;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record HuggingFaceSpaceRuntimeResponseDto(

        String stage,
        Hardware hardware,
        Integer sleepTime,
        String storage,
        Replicas replicas,
        String gcTimeout,
        List<JsonNode> volumes
    ) {
        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Hardware(

                String current,
                String requested
            ) {}

        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Replicas(

                Integer current,
                Integer requested
            ) {}
}
