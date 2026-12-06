package com.kamalkavin96.backend.huggingface.dto.response.model;

import java.time.OffsetDateTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public record HuggingFaceModelResponseDto(

        String id,
        String modelId,
        String author,
        String sha,

        @JsonProperty("private")
        Boolean privateModel,

        Boolean disabled,
        Long downloads,
        Long likes,
        String pipeline_tag,
        String library_name,
        List<String> tags,
        OffsetDateTime createdAt,
        OffsetDateTime lastModified,
        List<Sibling> siblings

) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Sibling(

            String rfilename,
            Long size,
            String blobId

    ) {}
}