package com.kamalkavin96.backend.aiven.dto.client.account.request;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.Map;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record AivenAuthenticationRequest(

        @Size(min = 1, max = 128) @JsonProperty("authentication_method_name") String authenticationMethodName,

        @Pattern(regexp = "internal|saml") @JsonProperty("authentication_method_type") String authenticationMethodType,

        @JsonProperty("authentication_method_enabled") Boolean authenticationMethodEnabled,

        @Min(300) @Max(1296000) @JsonProperty("auth_token_max_age_seconds") Integer authTokenMaxAgeSeconds,

        @JsonProperty("auth_token_extend_when_used") Boolean authTokenExtendWhenUsed,

        @Size(max = 36) @JsonProperty("auto_join_user_group_id") String autoJoinUserGroupId,

        @Size(max = 2048) @JsonProperty("saml_entity_id") String samlEntityId,

        @Size(max = 2048) @JsonProperty("saml_idp_url") String samlIdpUrl,

        @Size(max = 16384) @JsonProperty("saml_certificate") String samlCertificate,

        @JsonProperty("saml_field_mapping") Map<String, String> samlFieldMapping,

        @JsonProperty("saml_idp_login_allowed") Boolean samlIdpLoginAllowed,

        @JsonProperty("saml_join_groups") Boolean samlJoinGroups,

        @JsonProperty("saml_assertion_signed_enabled") Boolean samlAssertionSignedEnabled,

        @JsonProperty("saml_authn_requests_signed_enabled") Boolean samlAuthnRequestsSignedEnabled,

        @JsonProperty("saml_requested_authn_context_enabled") Boolean samlRequestedAuthnContextEnabled,

        @Pattern(regexp = "sha1|sha256|sha384|sha512") @JsonProperty("saml_digest_algorithm") String samlDigestAlgorithm,

        @Pattern(regexp = "rsa-sha1|dsa-sha1|rsa-sha256|rsa-sha384|rsa-sha512") @JsonProperty("saml_signature_algorithm") String samlSignatureAlgorithm,

        @Pattern(regexp = "adfs") @JsonProperty("saml_variant") String samlVariant,

        @JsonProperty("scim_enabled") Boolean scimEnabled

) {
}