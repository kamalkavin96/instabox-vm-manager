package com.kamalkavin96.backend.huggingface.dto.response.bucket;

import java.time.OffsetDateTime;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record HuggingFaceBucketFileResponseDto(

        String type,

        String path,

        Long size,

        String xetHash,

        String contentType,

        OffsetDateTime uploadedAt,

        Long mtime,

        Integer mtimeNanos,

        Integer mode

) {}