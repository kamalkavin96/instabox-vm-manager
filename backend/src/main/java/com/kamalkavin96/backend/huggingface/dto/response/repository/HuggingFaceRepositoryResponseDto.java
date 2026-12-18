package com.kamalkavin96.backend.huggingface.dto.response.repository;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record HuggingFaceRepositoryResponseDto(

        String url
    ) {}
