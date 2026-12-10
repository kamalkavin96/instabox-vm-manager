import { KeyRound } from "lucide-react";

import { skipToken } from "@reduxjs/toolkit/query";

import AppModal from "@/components/common/AppModal";

import {
    AppKeyValueTable,
} from "@/components/common/AppKeyValueTable";

import {
    AppSectionCard,
} from "@/components/common/AppSectionCard";

import {
    AppLoadingState,
} from "@/components/common/AppLoadingState";

import {
    AppErrorState,
} from "@/components/common/AppErrorState";

import {
    AppJsonViewer,
} from "@/components/common/AppJsonViewer";

import {
    AppStatusBadge,
} from "@/components/common/AppStatusBadge";

import { Button } from "@/components/ui/button";

import { useAppSelector } from "@/store/hooks";

import {
    selectAivenDisplayTimeZone,
} from "../../../store/aiven.selectors";

import {
    formatAivenDateTime,
} from "../../../utils/aivenFormat.utils";

import {
    normalizeAivenError,
} from "../../../utils/aivenError.utils";

import {
    useGetAivenAuthenticationMethodQuery,
} from "../services/aivenAuthenticationApi";


interface AuthenticationDetailsDialogProps {

    open: boolean;

    credentialId: number;

    accountId: string;

    methodId: string | null;

    onClose: () => void;

}


function booleanLabel(
    value: boolean | null | undefined,
) {

    return value == null
        ? "—"
        : value
            ? "Enabled"
            : "Disabled";

}


export function AuthenticationDetailsDialog({
    open,
    credentialId,
    accountId,
    methodId,
    onClose,
}: AuthenticationDetailsDialogProps) {

    const timeZone = useAppSelector(
        selectAivenDisplayTimeZone,
    );

    const {
        currentData: method,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetAivenAuthenticationMethodQuery(

        open && methodId

            ? {
                credentialId,
                accountId,
                methodId,
            }

            : skipToken,

    );


    if (!open) return null;


    return (
        <AppModal
            open={open}
            onClose={onClose}
            title={
                method?.authentication_method_name ??
                "Authentication Details"
            }
            icon={<KeyRound className="size-5" />}
            width={850}
            height={760}
            footer={
                <div className="flex justify-end">

                    <Button
                        variant="outline"
                        onClick={onClose}
                    >
                        Close
                    </Button>

                </div>
            }
        >

            {(isLoading || isFetching) && !method && (

                <AppLoadingState
                    title="Loading authentication details..."
                />

            )}


            {isError && !method && (

                <AppErrorState
                    description={
                        normalizeAivenError(error).message
                    }
                    onRetry={() => refetch()}
                />

            )}


            {method && (

                <div className="space-y-4">

                    {isError && (

                        <p
                            role="alert"
                            className="text-sm text-destructive"
                        >
                            {normalizeAivenError(error).message}
                        </p>

                    )}

                    <AppSectionCard
                        title="General Information"
                    >

                        <AppKeyValueTable
                            items={[

                                {
                                    id: "methodId",
                                    label: "Method ID",
                                    value: method.authentication_method_id,
                                    copyValue: method.authentication_method_id,
                                    monospace: true,
                                },

                                {
                                    id: "name",
                                    label: "Name",
                                    value: method.authentication_method_name,
                                },

                                {
                                    id: "type",
                                    label: "Type",
                                    value: method.authentication_method_type.toUpperCase(),
                                },

                                {
                                    id: "enabled",
                                    label: "Status",
                                    value: (

                                        <AppStatusBadge
                                            label={
                                                booleanLabel(
                                                    method.authentication_method_enabled,
                                                )
                                            }
                                            tone={
                                                method.authentication_method_enabled
                                                    ? "success"
                                                    : "neutral"
                                            }
                                        />

                                    ),
                                },

                                {
                                    id: "state",
                                    label: "State",
                                    value: method.state ?? "—",
                                },

                                {
                                    id: "account",
                                    label: "Account ID",
                                    value: method.account_id,
                                },

                                {
                                    id: "organization",
                                    label: "Organization ID",
                                    value: method.organization_id ?? "—",
                                },

                                {
                                    id: "group",
                                    label: "Auto Join Group",
                                    value: method.auto_join_user_group_id ?? "—",
                                },

                            ]}
                        />

                    </AppSectionCard>


                    <AppSectionCard
                        title="Token Configuration"
                    >

                        <AppKeyValueTable
                            items={[

                                {
                                    id: "age",
                                    label: "Maximum Token Age",
                                    value:
                                        method.auth_token_max_age_seconds == null
                                            ? "—"
                                            : `${method.auth_token_max_age_seconds} seconds`,
                                },

                                {
                                    id: "extend",
                                    label: "Extend When Used",
                                    value: booleanLabel(
                                        method.auth_token_extend_when_used,
                                    ),
                                },

                                {
                                    id: "mcp",
                                    label: "Internal MCP",
                                    value: booleanLabel(
                                        method.internal_mcp_enabled,
                                    ),
                                },

                                {
                                    id: "mcpReadOnly",
                                    label: "Internal MCP Read Only",
                                    value: booleanLabel(
                                        method.internal_mcp_read_only,
                                    ),
                                },

                            ]}
                        />

                    </AppSectionCard>


                    {method.authentication_method_type === "saml" && (

                        <>

                            <AppSectionCard
                                title="SAML Configuration"
                            >

                                <AppKeyValueTable
                                    items={[

                                        {
                                            id: "entity",
                                            label: "Entity ID",
                                            value: method.saml_entity_id ?? "—",
                                        },

                                        {
                                            id: "idp",
                                            label: "IdP URL",
                                            value: method.saml_idp_url ?? "—",
                                            copyValue: method.saml_idp_url ?? undefined,
                                        },

                                        {
                                            id: "acs",
                                            label: "ACS URL",
                                            value: method.saml_acs_url ?? "—",
                                            copyValue: method.saml_acs_url ?? undefined,
                                        },

                                        {
                                            id: "metadata",
                                            label: "Metadata URL",
                                            value: method.saml_metadata_url ?? "—",
                                            copyValue: method.saml_metadata_url ?? undefined,
                                        },

                                        {
                                            id: "digest",
                                            label: "Digest Algorithm",
                                            value: method.saml_digest_algorithm ?? "—",
                                        },

                                        {
                                            id: "signature",
                                            label: "Signature Algorithm",
                                            value: method.saml_signature_algorithm ?? "—",
                                        },

                                        {
                                            id: "variant",
                                            label: "Variant",
                                            value: method.saml_variant ?? "—",
                                        },

                                        {
                                            id: "idpLogin",
                                            label: "IdP Login",
                                            value: booleanLabel(
                                                method.saml_idp_login_allowed,
                                            ),
                                        },

                                        {
                                            id: "groups",
                                            label: "Join Groups",
                                            value: booleanLabel(
                                                method.saml_join_groups,
                                            ),
                                        },

                                        {
                                            id: "assertions",
                                            label: "Signed Assertions",
                                            value: booleanLabel(
                                                method.saml_assertion_signed_enabled,
                                            ),
                                        },

                                        {
                                            id: "requests",
                                            label: "Signed Authentication Requests",
                                            value: booleanLabel(
                                                method.saml_authn_requests_signed_enabled,
                                            ),
                                        },

                                        {
                                            id: "context",
                                            label: "Requested Authentication Context",
                                            value: booleanLabel(
                                                method.saml_requested_authn_context_enabled,
                                            ),
                                        },

                                        {
                                            id: "scim",
                                            label: "SCIM",
                                            value: booleanLabel(
                                                method.scim_enabled,
                                            ),
                                        },

                                        {
                                            id: "scimUrl",
                                            label: "SCIM URL",
                                            value: method.scim_url ?? "—",
                                        },

                                    ]}
                                />

                            </AppSectionCard>


                            <AppSectionCard
                                title="Certificate Information"
                            >

                                <AppKeyValueTable
                                    items={[

                                        {
                                            id: "issuer",
                                            label: "Issuer",
                                            value: method.saml_certificate_issuer ?? "—",
                                        },

                                        {
                                            id: "subject",
                                            label: "Subject",
                                            value: method.saml_certificate_subject ?? "—",
                                        },

                                        {
                                            id: "validFrom",
                                            label: "Valid From",
                                            value: formatAivenDateTime(
                                                method.saml_certificate_not_valid_before,
                                                timeZone,
                                            ),
                                        },

                                        {
                                            id: "validUntil",
                                            label: "Valid Until",
                                            value: formatAivenDateTime(
                                                method.saml_certificate_not_valid_after,
                                                timeZone,
                                            ),
                                        },

                                    ]}
                                />

                                {method.saml_certificate && (

                                    <details className="mt-4">

                                        <summary className="cursor-pointer text-sm">
                                            View Public Certificate
                                        </summary>

                                        <pre className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted p-3 text-xs">
                                            {method.saml_certificate}
                                        </pre>

                                    </details>

                                )}

                                {method.saml_sp_certificate && (

                                    <details className="mt-4">

                                        <summary className="cursor-pointer text-sm">
                                            View Service Provider Certificate
                                        </summary>

                                        <pre className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted p-3 text-xs">
                                            {method.saml_sp_certificate}
                                        </pre>

                                    </details>

                                )}

                            </AppSectionCard>


                            <AppJsonViewer
                                title="SAML Field Mapping"
                                data={method.saml_field_mapping ?? {}}
                                copyable
                            />

                        </>

                    )}


                    <AppSectionCard title="Activity">

                        <AppKeyValueTable
                            items={[

                                {
                                    id: "created",
                                    label: "Created At",
                                    value: formatAivenDateTime(
                                        method.create_time,
                                        timeZone,
                                    ),
                                },

                                {
                                    id: "updated",
                                    label: "Updated At",
                                    value: formatAivenDateTime(
                                        method.update_time,
                                        timeZone,
                                    ),
                                },

                                {
                                    id: "deleted",
                                    label: "Deleted At",
                                    value: formatAivenDateTime(
                                        method.delete_time,
                                        timeZone,
                                    ),
                                },

                            ]}
                        />

                    </AppSectionCard>

                </div>

            )}

        </AppModal>
    );

}