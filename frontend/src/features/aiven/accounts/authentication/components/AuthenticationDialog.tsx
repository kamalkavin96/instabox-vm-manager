import {
    useId,
    useRef,
    useState,
    type FormEvent,
} from "react";

import {
    KeyRound,
    Loader2,
} from "lucide-react";

import { toast } from "sonner";

import AppModal from "@/components/common/AppModal";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
    getAivenErrorMessage,
} from "../../../utils/aivenError.utils";

import {
    useCreateAivenAuthenticationMethodMutation,
    useUpdateAivenAuthenticationMethodMutation,
} from "../services/aivenAuthenticationApi";

import type {
    AivenAuthentication,
    AivenAuthenticationRequest,
    AivenAuthenticationType,
    AivenSamlDigestAlgorithm,
    AivenSamlSignatureAlgorithm,
} from "../types/aivenAuthentication.types";


interface AuthenticationDialogProps {

    open: boolean;

    credentialId: number;

    accountId: string;

    method?: AivenAuthentication;

    onClose: () => void;

}


interface BooleanFieldProps {

    label: string;

    value: boolean | undefined;

    onChange: (
        value: boolean | undefined,
    ) => void;

}


const selectClassName =
    "h-9 w-full rounded-md border bg-background px-3 text-sm";


function BooleanField({
    label,
    value,
    onChange,
}: BooleanFieldProps) {

    const id = useId();

    return (
        <div className="space-y-2">

            <Label htmlFor={id}>
                {label}
            </Label>

            <select
                id={id}
                className={selectClassName}
                value={
                    value === undefined
                        ? ""
                        : String(value)
                }
                onChange={(event) => {

                    const selected = event.target.value;

                    onChange(
                        selected === ""
                            ? undefined
                            : selected === "true",
                    );

                }}
            >

                <option value="">
                    Not specified
                </option>

                <option value="true">
                    Enabled
                </option>

                <option value="false">
                    Disabled
                </option>

            </select>

        </div>
    );

}


export function AuthenticationDialog(
    props: AuthenticationDialogProps,
) {

    if (!props.open) return null;

    return (
        <AuthenticationDialogContent
            key={
                `${props.credentialId}:${props.accountId}:${props.method?.authentication_method_id ?? "create"}`
            }
            {...props}
        />
    );

}


function AuthenticationDialogContent({
    open,
    credentialId,
    accountId,
    method,
    onClose,
}: AuthenticationDialogProps) {

    const formId = useId();

    const submitting = useRef(false);

    const isEdit = method !== undefined;

    const [name, setName] = useState(
        method?.authentication_method_name ?? "",
    );

    const [type, setType] = useState(
        method?.authentication_method_type ?? "internal",
    );

    const [enabled, setEnabled] =
        useState<boolean | undefined>(
            method?.authentication_method_enabled ?? undefined,
        );

    const [maxAge, setMaxAge] = useState(
        method?.auth_token_max_age_seconds?.toString() ?? "",
    );

    const [extendToken, setExtendToken] =
        useState<boolean | undefined>(
            method?.auth_token_extend_when_used ?? undefined,
        );

    const [groupId, setGroupId] = useState(
        method?.auto_join_user_group_id ?? "",
    );

    const [entityId, setEntityId] = useState(
        method?.saml_entity_id ?? "",
    );

    const [idpUrl, setIdpUrl] = useState(
        method?.saml_idp_url ?? "",
    );

    const [certificate, setCertificate] =
        useState("");

    const [fieldMapping, setFieldMapping] = useState(
        method?.saml_field_mapping
            ? JSON.stringify(
                method.saml_field_mapping,
                null,
                2,
            )
            : "",
    );

    const [idpLogin, setIdpLogin] =
        useState<boolean | undefined>(
            method?.saml_idp_login_allowed ?? undefined,
        );

    const [joinGroups, setJoinGroups] =
        useState<boolean | undefined>(
            method?.saml_join_groups ?? undefined,
        );

    const [assertionSigned, setAssertionSigned] =
        useState<boolean | undefined>(
            method?.saml_assertion_signed_enabled ?? undefined,
        );

    const [requestsSigned, setRequestsSigned] =
        useState<boolean | undefined>(
            method?.saml_authn_requests_signed_enabled ?? undefined,
        );

    const [authnContext, setAuthnContext] =
        useState<boolean | undefined>(
            method?.saml_requested_authn_context_enabled ?? undefined,
        );

    const [digest, setDigest] = useState(
        method?.saml_digest_algorithm ?? "",
    );

    const [signature, setSignature] = useState(
        method?.saml_signature_algorithm ?? "",
    );

    const [variant, setVariant] = useState(
        method?.saml_variant ?? "",
    );

    const [scimEnabled, setScimEnabled] =
        useState<boolean | undefined>(
            method?.scim_enabled ?? undefined,
        );


    const [
        createMethod,
        { isLoading: isCreating },
    ] = useCreateAivenAuthenticationMethodMutation();

    const [
        updateMethod,
        { isLoading: isUpdating },
    ] = useUpdateAivenAuthenticationMethodMutation();

    const busy = isCreating || isUpdating;


    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ) {

        event.preventDefault();

        if (submitting.current) return;

        const methodName = name.trim();

        if (!methodName || methodName.length > 128) {

            toast.error(
                "Method name must contain 1–128 characters.",
            );

            return;

        }

        if (type !== "internal" && type !== "saml") {

            toast.error(
                "Unsupported authentication method type.",
            );

            return;

        }

        const tokenAge = maxAge.trim()
            ? Number(maxAge)
            : undefined;

        if (
            tokenAge !== undefined &&
            (
                !Number.isInteger(tokenAge) ||
                tokenAge < 300 ||
                tokenAge > 1296000
            )
        ) {

            toast.error(
                "Token lifetime must be between 300 and 1296000 seconds.",
            );

            return;

        }


        let mapping: Record<string, string> | undefined;

        if (type === "saml" && fieldMapping.trim()) {

            try {

                const parsed: unknown =
                    JSON.parse(fieldMapping);

                if (
                    parsed === null ||
                    typeof parsed !== "object" ||
                    Array.isArray(parsed) ||
                    !Object.values(parsed).every(
                        (value) => typeof value === "string",
                    )
                ) {

                    throw new Error("Invalid mapping");

                }

                mapping = parsed as Record<string, string>;

            } catch {

                toast.error(
                    "Field mapping must be a JSON object containing string values.",
                );

                return;

            }

        }


        const request: AivenAuthenticationRequest = {

            authentication_method_name: methodName,

            ...(!isEdit
                ? {
                    authentication_method_type:
                        type as AivenAuthenticationType,
                }
                : {
                    authentication_method_enabled: enabled,
                }),

            auth_token_max_age_seconds: tokenAge,

            auth_token_extend_when_used: extendToken,

            auto_join_user_group_id:
                groupId.trim() || undefined,

        };


        if (type === "saml") {

            const certificateValue = certificate.trim();

            if (
                certificateValue &&
                (
                    !certificateValue.includes(
                        "-----BEGIN CERTIFICATE-----",
                    ) ||
                    certificateValue.includes("PRIVATE KEY")
                )
            ) {

                toast.error(
                    "Provide a public X.509 certificate in PEM format, not a private key.",
                );

                return;

            }

            Object.assign(request, {

                saml_entity_id:
                    entityId.trim() || undefined,

                saml_idp_url:
                    idpUrl.trim() || undefined,

                saml_certificate:
                    certificateValue || undefined,

                saml_field_mapping: mapping,

                saml_idp_login_allowed: idpLogin,

                saml_join_groups: joinGroups,

                saml_assertion_signed_enabled:
                    assertionSigned,

                saml_authn_requests_signed_enabled:
                    requestsSigned,

                saml_requested_authn_context_enabled:
                    authnContext,

                saml_digest_algorithm:
                    digest
                        ? digest as AivenSamlDigestAlgorithm
                        : undefined,

                saml_signature_algorithm:
                    signature
                        ? signature as AivenSamlSignatureAlgorithm
                        : undefined,

                saml_variant:
                    variant === "adfs"
                        ? "adfs"
                        : undefined,

                scim_enabled: scimEnabled,

            });

        }


        submitting.current = true;

        try {

            if (method) {

                await updateMethod({

                    credentialId,

                    accountId,

                    methodId:
                        method.authentication_method_id,

                    request,

                }).unwrap();

            } else {

                await createMethod({

                    credentialId,

                    accountId,

                    request,

                }).unwrap();

            }

            toast.success(
                isEdit
                    ? "Authentication method updated"
                    : "Authentication method created",
            );

            onClose();

        } catch (error) {

            toast.error(
                getAivenErrorMessage(error),
            );

        } finally {

            submitting.current = false;

        }

    }


    return (
        <AppModal
            open={open}
            onClose={onClose}
            title={
                isEdit
                    ? "Edit Authentication Method"
                    : "Create Authentication Method"
            }
            description="Configure account authentication."
            icon={<KeyRound className="size-5" />}
            busy={busy}
            width={760}
            height={740}
            footer={
                <div className="flex justify-end gap-2">

                    <Button
                        type="button"
                        variant="outline"
                        disabled={busy}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        type="submit"
                        form={formId}
                        disabled={busy}
                    >
                        {busy && (
                            <Loader2 className="size-4 animate-spin" />
                        )}

                        {isEdit
                            ? "Save Changes"
                            : "Create Method"}
                    </Button>

                </div>
            }
        >

            <form
                id={formId}
                onSubmit={handleSubmit}
            >

                <fieldset
                    disabled={busy}
                    className="space-y-6"
                >

                    {/* General configuration */}

                    <section className="space-y-4">

                        <h3 className="text-sm font-semibold">
                            General Configuration
                        </h3>

                        <div className="grid gap-4 sm:grid-cols-2">

                            <div className="space-y-2">

                                <Label htmlFor={`${formId}-name`}>
                                    Method Name *
                                </Label>

                                <Input
                                    id={`${formId}-name`}
                                    value={name}
                                    maxLength={128}
                                    required
                                    onChange={(event) =>
                                        setName(event.target.value)
                                    }
                                />

                            </div>

                            <div className="space-y-2">

                                <Label htmlFor={`${formId}-type`}>
                                    Authentication Type
                                </Label>

                                <select
                                    id={`${formId}-type`}
                                    className={selectClassName}
                                    value={type}
                                    disabled={isEdit}
                                    onChange={(event) =>
                                        setType(event.target.value)
                                    }
                                >

                                    <option value="internal">
                                        Internal
                                    </option>

                                    <option value="saml">
                                        SAML
                                    </option>

                                </select>

                            </div>

                            {isEdit && (

                                <BooleanField
                                    label="Method Status"
                                    value={enabled}
                                    onChange={setEnabled}
                                />

                            )}

                            <div className="space-y-2">

                                <Label htmlFor={`${formId}-group`}>
                                    Auto Join User Group ID
                                </Label>

                                <Input
                                    id={`${formId}-group`}
                                    value={groupId}
                                    maxLength={36}
                                    onChange={(event) =>
                                        setGroupId(event.target.value)
                                    }
                                />

                            </div>

                        </div>

                    </section>


                    {/* Token configuration */}

                    <section className="space-y-4 border-t pt-4">

                        <h3 className="text-sm font-semibold">
                            Token Configuration
                        </h3>

                        <div className="grid gap-4 sm:grid-cols-2">

                            <div className="space-y-2">

                                <Label htmlFor={`${formId}-age`}>
                                    Token Lifetime (seconds)
                                </Label>

                                <Input
                                    id={`${formId}-age`}
                                    type="number"
                                    min={300}
                                    max={1296000}
                                    step={1}
                                    value={maxAge}
                                    placeholder="Provider default"
                                    onChange={(event) =>
                                        setMaxAge(event.target.value)
                                    }
                                />

                                <p className="text-xs text-muted-foreground">
                                    Minimum 5 minutes, maximum 15 days.
                                </p>

                            </div>

                            <BooleanField
                                label="Extend Token When Used"
                                value={extendToken}
                                onChange={setExtendToken}
                            />

                        </div>

                    </section>


                    {/* SAML configuration */}

                    {type === "saml" && (

                        <section className="space-y-4 border-t pt-4">

                            <h3 className="text-sm font-semibold">
                                SAML Configuration
                            </h3>

                            <div className="space-y-2">

                                <Label htmlFor={`${formId}-entity`}>
                                    SAML Entity ID
                                </Label>

                                <Input
                                    id={`${formId}-entity`}
                                    value={entityId}
                                    maxLength={2048}
                                    onChange={(event) =>
                                        setEntityId(event.target.value)
                                    }
                                />

                            </div>

                            <div className="space-y-2">

                                <Label htmlFor={`${formId}-idp`}>
                                    Identity Provider URL
                                </Label>

                                <Input
                                    id={`${formId}-idp`}
                                    type="url"
                                    value={idpUrl}
                                    maxLength={2048}
                                    onChange={(event) =>
                                        setIdpUrl(event.target.value)
                                    }
                                />

                            </div>

                            <div className="space-y-2">

                                <Label htmlFor={`${formId}-certificate`}>
                                    Public SAML Certificate
                                </Label>

                                <Textarea
                                    id={`${formId}-certificate`}
                                    value={certificate}
                                    maxLength={16384}
                                    rows={5}
                                    className="font-mono text-xs"
                                    placeholder={
                                        isEdit
                                            ? "Leave blank to retain existing certificate"
                                            : "-----BEGIN CERTIFICATE-----"
                                    }
                                    onChange={(event) =>
                                        setCertificate(event.target.value)
                                    }
                                />

                            </div>

                            <div className="space-y-2">

                                <Label htmlFor={`${formId}-mapping`}>
                                    SAML Field Mapping (JSON)
                                </Label>

                                <Textarea
                                    id={`${formId}-mapping`}
                                    value={fieldMapping}
                                    rows={4}
                                    className="font-mono text-xs"
                                    placeholder="{}"
                                    onChange={(event) =>
                                        setFieldMapping(event.target.value)
                                    }
                                />

                            </div>


                            <div className="grid gap-4 sm:grid-cols-2">

                                <BooleanField
                                    label="Allow IdP Login"
                                    value={idpLogin}
                                    onChange={setIdpLogin}
                                />

                                <BooleanField
                                    label="Join Groups"
                                    value={joinGroups}
                                    onChange={setJoinGroups}
                                />

                                <BooleanField
                                    label="Signed Assertions"
                                    value={assertionSigned}
                                    onChange={setAssertionSigned}
                                />

                                <BooleanField
                                    label="Signed Authentication Requests"
                                    value={requestsSigned}
                                    onChange={setRequestsSigned}
                                />

                                <BooleanField
                                    label="Requested Authentication Context"
                                    value={authnContext}
                                    onChange={setAuthnContext}
                                />

                                <BooleanField
                                    label="SCIM Enabled"
                                    value={scimEnabled}
                                    onChange={setScimEnabled}
                                />

                                <div className="space-y-2">

                                    <Label htmlFor={`${formId}-digest`}>
                                        Digest Algorithm
                                    </Label>

                                    <select
                                        id={`${formId}-digest`}
                                        className={selectClassName}
                                        value={digest}
                                        onChange={(event) =>
                                            setDigest(event.target.value)
                                        }
                                    >

                                        <option value="">
                                            Not specified
                                        </option>

                                        <option value="sha256">SHA-256</option>
                                        <option value="sha384">SHA-384</option>
                                        <option value="sha512">SHA-512</option>
                                        <option value="sha1">SHA-1 (Legacy)</option>

                                    </select>

                                </div>

                                <div className="space-y-2">

                                    <Label htmlFor={`${formId}-signature`}>
                                        Signature Algorithm
                                    </Label>

                                    <select
                                        id={`${formId}-signature`}
                                        className={selectClassName}
                                        value={signature}
                                        onChange={(event) =>
                                            setSignature(event.target.value)
                                        }
                                    >

                                        <option value="">
                                            Not specified
                                        </option>

                                        <option value="rsa-sha256">
                                            RSA SHA-256
                                        </option>

                                        <option value="rsa-sha384">
                                            RSA SHA-384
                                        </option>

                                        <option value="rsa-sha512">
                                            RSA SHA-512
                                        </option>

                                        <option value="rsa-sha1">
                                            RSA SHA-1 (Legacy)
                                        </option>

                                        <option value="dsa-sha1">
                                            DSA SHA-1 (Legacy)
                                        </option>

                                    </select>

                                </div>

                                <div className="space-y-2">

                                    <Label htmlFor={`${formId}-variant`}>
                                        SAML Variant
                                    </Label>

                                    <select
                                        id={`${formId}-variant`}
                                        className={selectClassName}
                                        value={variant}
                                        onChange={(event) =>
                                            setVariant(event.target.value)
                                        }
                                    >

                                        <option value="">
                                            Not specified
                                        </option>

                                        <option value="adfs">
                                            ADFS
                                        </option>

                                    </select>

                                </div>

                            </div>

                        </section>

                    )}

                </fieldset>

            </form>

        </AppModal>
    );

}