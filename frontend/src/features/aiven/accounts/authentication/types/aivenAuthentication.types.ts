import type {
    AivenAccountArgs,
} from "../../../types/aiven.common.types";


export type AivenAuthenticationType =
    | "internal"
    | "saml";


export type AivenSamlDigestAlgorithm =
    | "sha1"
    | "sha256"
    | "sha384"
    | "sha512";


export type AivenSamlSignatureAlgorithm =
    | "rsa-sha1"
    | "dsa-sha1"
    | "rsa-sha256"
    | "rsa-sha384"
    | "rsa-sha512";


export interface AivenAuthentication {

    account_id: string;

    organization_id: string | null;

    authentication_method_id: string;

    authentication_method_name: string;

    authentication_method_type: string;

    authentication_method_enabled: boolean | null;

    auth_token_max_age_seconds: number | null;

    auth_token_extend_when_used: boolean | null;

    auto_join_user_group_id: string | null;

    internal_mcp_enabled: boolean | null;

    internal_mcp_read_only: boolean | null;

    saml_entity_id: string | null;

    saml_idp_url: string | null;

    saml_acs_url: string | null;

    saml_metadata_url: string | null;

    saml_certificate: string | null;

    saml_sp_certificate: string | null;

    saml_certificate_issuer: string | null;

    saml_certificate_subject: string | null;

    saml_certificate_not_valid_before: string | null;

    saml_certificate_not_valid_after: string | null;

    saml_field_mapping: Record<string, string> | null;

    saml_idp_login_allowed: boolean | null;

    saml_join_groups: boolean | null;

    saml_assertion_signed_enabled: boolean | null;

    saml_authn_requests_signed_enabled: boolean | null;

    saml_requested_authn_context_enabled: boolean | null;

    saml_digest_algorithm: string | null;

    saml_signature_algorithm: string | null;

    saml_variant: string | null;

    scim_enabled: boolean | null;

    scim_url: string | null;

    state: string | null;

    create_time: string | null;

    update_time: string | null;

    delete_time: string | null;

}


export interface AivenAuthenticationRequest {

    authentication_method_name?: string;

    authentication_method_type?: AivenAuthenticationType;

    authentication_method_enabled?: boolean;

    auth_token_max_age_seconds?: number;

    auth_token_extend_when_used?: boolean;

    auto_join_user_group_id?: string;

    saml_entity_id?: string;

    saml_idp_url?: string;

    saml_certificate?: string;

    saml_field_mapping?: Record<string, string>;

    saml_idp_login_allowed?: boolean;

    saml_join_groups?: boolean;

    saml_assertion_signed_enabled?: boolean;

    saml_authn_requests_signed_enabled?: boolean;

    saml_requested_authn_context_enabled?: boolean;

    saml_digest_algorithm?: AivenSamlDigestAlgorithm;

    saml_signature_algorithm?: AivenSamlSignatureAlgorithm;

    saml_variant?: "adfs";

    scim_enabled?: boolean;

}


export interface AivenAuthenticationArgs
    extends AivenAccountArgs {

    methodId: string;

}


export interface AivenAuthenticationCreateArgs
    extends AivenAccountArgs {

    request: AivenAuthenticationRequest;

}


export interface AivenAuthenticationUpdateArgs
    extends AivenAuthenticationArgs {

    request: AivenAuthenticationRequest;

}