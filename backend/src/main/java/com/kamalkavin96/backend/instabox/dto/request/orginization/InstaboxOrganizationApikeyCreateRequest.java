package com.kamalkavin96.backend.instabox.dto.request.orginization;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data 
public class InstaboxOrganizationApikeyCreateRequest {

    @NotBlank(message = "API key is required")
    private String apiKey;

}
