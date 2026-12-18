package com.kamalkavin96.backend.mongodb.atlas.account.dto;

import jakarta.validation.constraints.Size;

public record AtlasUpdateAccountRequest(

        @Size(max = 150)
        String accountName,

        @Size(max = 2000)
        String description,

        Boolean enabled
    ) {}
