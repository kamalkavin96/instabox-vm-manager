package com.kamalkavin96.backend.instabox.dto.request.orginization;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data 
public class InstaboxOrganizationNameCreateRequest {

    @NotBlank(message = "Organization name is required")
    private String organizationName;
}
