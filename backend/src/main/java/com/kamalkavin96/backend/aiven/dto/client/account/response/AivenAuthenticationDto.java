package com.kamalkavin96.backend.aiven.dto.client.account.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.Instant;
import java.util.Map;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenAuthenticationDto(

        @JsonProperty("account_id")
        String accountId,

        @JsonProperty("organization_id")
        String organizationId,

        @JsonProperty("authentication_method_id")
        String authenticationMethodId,

        @JsonProperty("authentication_method_name")
        String authenticationMethodName,

        @JsonProperty("authentication_method_type")
        String authenticationMethodType,

        @JsonProperty("authentication_method_enabled")
        Boolean authenticationMethodEnabled,

        @JsonProperty("auth_token_max_age_seconds")
        Integer authTokenMaxAgeSeconds,

        @JsonProperty("auth_token_extend_when_used")
        Boolean authTokenExtendWhenUsed,

        @JsonProperty("auto_join_user_group_id")
        String autoJoinUserGroupId,

        @JsonProperty("internal_mcp_enabled")
        Boolean internalMcpEnabled,

        @JsonProperty("internal_mcp_read_only")
        Boolean internalMcpReadOnly,

        @JsonProperty("saml_entity_id")
        String samlEntityId,

        @JsonProperty("saml_idp_url")
        String samlIdpUrl,

        @JsonProperty("saml_acs_url")
        String samlAcsUrl,

        @JsonProperty("saml_metadata_url")
        String samlMetadataUrl,

        @JsonProperty("saml_certificate")
        String samlCertificate,

        @JsonProperty("saml_sp_certificate")
        String samlSpCertificate,

        @JsonProperty("saml_certificate_issuer")
        String samlCertificateIssuer,

        @JsonProperty("saml_certificate_subject")
        String samlCertificateSubject,

        @JsonProperty("saml_certificate_not_valid_before")
        Instant samlCertificateNotValidBefore,

        @JsonProperty("saml_certificate_not_valid_after")
        Instant samlCertificateNotValidAfter,

        @JsonProperty("saml_field_mapping")
        Map<String, String> samlFieldMapping,

        @JsonProperty("saml_idp_login_allowed")
        Boolean samlIdpLoginAllowed,

        @JsonProperty("saml_join_groups")
        Boolean samlJoinGroups,

        @JsonProperty("saml_assertion_signed_enabled")
        Boolean samlAssertionSignedEnabled,

        @JsonProperty("saml_authn_requests_signed_enabled")
        Boolean samlAuthnRequestsSignedEnabled,

        @JsonProperty("saml_requested_authn_context_enabled")
        Boolean samlRequestedAuthnContextEnabled,

        @JsonProperty("saml_digest_algorithm")
        String samlDigestAlgorithm,

        @JsonProperty("saml_signature_algorithm")
        String samlSignatureAlgorithm,

        @JsonProperty("saml_variant")
        String samlVariant,

        @JsonProperty("scim_enabled")
        Boolean scimEnabled,

        @JsonProperty("scim_url")
        String scimUrl,

        String state,

        @JsonProperty("create_time")
        Instant createTime,

        @JsonProperty("update_time")
        Instant updateTime,

        @JsonProperty("delete_time")
        Instant deleteTime

) {
}