package com.kamalkavin96.backend.cloudflare.dto.response.dns;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public record CloudflareDnsRecordResponseDto(

        String id,

        String name,

        String type,

        String content,

        Integer ttl,

        Boolean proxied,

        Boolean proxiable,

        Integer priority,

        String comment,

        List<String> tags,

        Map<String, Object> data,

        Map<String, Object> settings,

        Map<String, Object> meta,

        @JsonProperty("created_on")
        OffsetDateTime createdOn,

        @JsonProperty("modified_on")
        OffsetDateTime modifiedOn,

        @JsonProperty("comment_modified_on")
        OffsetDateTime commentModifiedOn,

        @JsonProperty("tags_modified_on")
        OffsetDateTime tagsModifiedOn

) {
}