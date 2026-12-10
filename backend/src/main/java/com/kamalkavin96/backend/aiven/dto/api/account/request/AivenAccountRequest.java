package com.kamalkavin96.backend.aiven.dto.api.account.request;

import com.kamalkavin96.backend.aiven.dto.client.account.request.AivenAccountCreateRequest;
import com.kamalkavin96.backend.aiven.dto.client.account.request.AivenAccountUpdateRequest;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AivenAccountRequest(

        @NotBlank
        @Size(max = 83)
        String accountName,

        @Size(max = 36)
        String parentAccountId,

        @Size(min = 36, max = 36)
        String primaryBillingGroupId

) {

    public AivenAccountCreateRequest toCreateRequest() {

        return new AivenAccountCreateRequest(
                accountName.trim(),
                parentAccountId,
                primaryBillingGroupId
        );
    }

    public AivenAccountUpdateRequest toUpdateRequest() {

        return new AivenAccountUpdateRequest(
                accountName.trim(),
                primaryBillingGroupId
        );
    }
}