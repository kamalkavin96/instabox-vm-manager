package com.kamalkavin96.backend.huggingface.dto.response.dataset;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.OffsetDateTime;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record HuggingFaceDatasetResponseDto(

        String id,
        String author,
        String sha,
        @JsonProperty("private")
        Boolean privateDataset,

        Boolean disabled,
        Long downloads,
        Long likes,
        List<String> tags,
        OffsetDateTime createdAt,
        OffsetDateTime lastModified,
        List<Sibling> siblings
    ) {
        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Sibling(

                String rfilename,
                Long size
            ) {}
}
