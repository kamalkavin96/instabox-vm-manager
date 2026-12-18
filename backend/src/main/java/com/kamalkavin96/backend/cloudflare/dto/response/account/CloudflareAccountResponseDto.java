package com.kamalkavin96.backend.cloudflare.dto.response.account;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.OffsetDateTime;
import java.util.Map;

@JsonIgnoreProperties(ignoreUnknown = true)
public record CloudflareAccountResponseDto(

        String id,
        String name,
        String type,
        @JsonProperty("created_on")
        OffsetDateTime createdOn,

        @JsonProperty("managed_by")
        Map<String, Object> managedBy,

        Settings settings
    ) {
        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Settings(

                @JsonProperty("enforce_twofactor")
                Boolean enforceTwoFactor,

                @JsonProperty("access_approval_expiry")
                String accessApprovalExpiry,

                @JsonProperty("api_access_enabled")
                Boolean apiAccessEnabled,

                @JsonProperty("use_account_custom_ns_by_default")
                Boolean useAccountCustomNsByDefault,

                @JsonProperty("abuse_contact_email")
                String abuseContactEmail,

                @JsonProperty("default_nameservers")
                String defaultNameservers
            ) {}
}
