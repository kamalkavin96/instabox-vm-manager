package com.kamalkavin96.backend.aiven.dto.api.service.request;

import jakarta.validation.constraints.Size;

public record AivenServiceLocalSettingsRequest(

        @Size(max = 1000) String description,

        Boolean enabled

) {

    public boolean isEmpty() {

        return description == null &&
                enabled == null;
    }
}