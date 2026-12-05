package com.kamalkavin96.backend.instabox.dto.request.orginization;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data 
public class InstaboxOrganizationCreateRequest {

    @NotBlank(message = "API key is required")
    private String apiKey;

    @NotBlank(message = "Organization name is required")
    private String organizationName;
}
