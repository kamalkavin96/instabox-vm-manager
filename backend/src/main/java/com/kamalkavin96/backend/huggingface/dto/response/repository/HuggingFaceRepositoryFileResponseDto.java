package com.kamalkavin96.backend.huggingface.dto.response.repository;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record HuggingFaceRepositoryFileResponseDto(

        String type,
        String oid,
        Long size,
        String path,
        Lfs lfs
    ) {
        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Lfs(

                String oid,
                Long size,
                Long pointerSize
            ) {}
}
