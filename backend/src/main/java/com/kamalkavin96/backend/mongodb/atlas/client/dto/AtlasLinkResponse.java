package com.kamalkavin96.backend.mongodb.atlas.client.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AtlasLinkResponse(

        String href,
        String rel
    ) {}
