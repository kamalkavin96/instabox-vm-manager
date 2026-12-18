package com.kamalkavin96.backend.huggingface.dto.request.repository;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record HuggingFaceCreateRepositoryRequestDto(

        String name,
        String organization,
        String type,
        @JsonProperty("private")
        Boolean privateRepository,

        String sdk
    ) {}
