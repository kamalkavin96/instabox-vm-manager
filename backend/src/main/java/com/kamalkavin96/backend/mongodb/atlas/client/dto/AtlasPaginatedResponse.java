package com.kamalkavin96.backend.mongodb.atlas.client.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AtlasPaginatedResponse<T>(

        List<T> results,

        Long totalCount,

        List<AtlasLinkResponse> links

) {

    public boolean hasNextLink() {

        return links != null

                && links.stream()

                        .anyMatch(link ->

                        link != null

                                && "next".equalsIgnoreCase(
                                        link.rel()));
    }

    public boolean hasTotalCount() {

        return totalCount != null

                && totalCount >= 0;
    }
}