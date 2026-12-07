import { useEffect, useState } from "react";

import {
    Cloud,
    Eye,
    EyeOff,
    Loader2,
    ShieldCheck,
    ShieldAlert,
    KeyRound,
    Info,
} from "lucide-react";

import { toast } from "sonner";

import AppModal from "@/components/common/AppModal";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { awsCredentialApi } from "../api/awsCredentialApi";

import type {
    AwsAccount,
    AwsAccountRequest,
    AwsAuthenticationType,
    AwsIdentity,
} from "../types/awsAccount.types";

interface Props {
    open: boolean;
    account?: AwsAccount;
    onClose: () => void;
    onSuccess: () => void;
}

const initialForm: AwsAccountRequest = {
    accountName: "",
    authenticationType: "ACCESS_KEY",
    defaultRegion: "ap-south-1",
};

const authenticationOptions: {
    value: AwsAuthenticationType;
    label: string;
}[] = [
    {
        value: "ACCESS_KEY",
        label: "Permanent Access Key",
    },
    {
        value: "TEMPORARY_CREDENTIALS",
        label: "Temporary Credentials",
    },
    {
        value: "ASSUME_ROLE",
        label: "Assume IAM Role",
    },
    {
        value: "DEFAULT_CREDENTIALS",
        label: "Default Credentials",
    },
];

export default function AwsAccountFormModal({
    open,
    account,
    onClose,
    onSuccess,
}: Props) {

    const [form, setForm] =
        useState<AwsAccountRequest>(initialForm);

    const [identity, setIdentity] =
        useState<AwsIdentity | null>(null);

    const [verifying, setVerifying] = useState(false);

    const [submitting, setSubmitting] = useState(false);

    const [showSecret, setShowSecret] = useState(false);

    const [showToken, setShowToken] = useState(false);

    const [expiration, setExpiration] = useState("");

    const [error, setError] = useState<string | null>(null);

    const busy = verifying || submitting;

    const temporary =
        form.authenticationType === "TEMPORARY_CREDENTIALS";

    const assumeRole =
        form.authenticationType === "ASSUME_ROLE";

    const requiresKeys =
        form.authenticationType === "ACCESS_KEY" ||
        temporary;

    const defaultCredentials =
        form.authenticationType === "DEFAULT_CREDENTIALS";

    const showExpiration =
        temporary || (assumeRole && Boolean(form.sessionToken));

    // ==================== RESET ====================

    useEffect(() => {

        setForm(
            open
                ? {
                    ...initialForm,
                    accountName: account?.accountName ?? "",
                    authenticationType:
                        account?.authenticationType ?? "ACCESS_KEY",
                    defaultRegion:
                        account?.defaultRegion ?? "ap-south-1",
                    roleArn: account?.roleArn ?? undefined,
                }
                : initialForm
        );

        setIdentity(null);
        setShowSecret(false);
        setShowToken(false);
        setExpiration("");
        setError(null);

    }, [
        open,
        account?.id,
        account?.accountName,
        account?.authenticationType,
        account?.defaultRegion,
        account?.roleArn,
    ]);

    // ==================== UPDATE FIELD ====================

    const updateField = <K extends keyof AwsAccountRequest,>(
        key: K,
        value: AwsAccountRequest[K]
    ) => {

        setForm((previous) => ({
            ...previous,
            [key]: value,
        }));

        if (key === "sessionToken" && !value && assumeRole) {
            setExpiration("");
        }

        setIdentity(null);
        setError(null);
    };

    const changeAuthentication = (
        authenticationType: AwsAuthenticationType
    ) => {

        setForm((previous) => ({
            accountName: previous.accountName,
            defaultRegion: previous.defaultRegion,
            authenticationType,
        }));

        setIdentity(null);
        setError(null);
        setExpiration("");
        setShowSecret(false);
        setShowToken(false);
    };

    // ==================== VALIDATION ====================

    const validate = () => {

        if (!form.accountName.trim()) {
            throw new Error("Account name is required");
        }

        if (!form.defaultRegion.trim()) {
            throw new Error("Default region is required");
        }

        if (
            requiresKeys &&
            (
                !form.accessKeyId?.trim() ||
                !form.secretAccessKey?.trim()
            )
        ) {
            throw new Error("Both AWS access keys are required");
        }

        if (temporary && !form.sessionToken?.trim()) {
            throw new Error("Session token is required");
        }

        if (assumeRole) {

            if (!form.roleArn?.trim()) {
                throw new Error("Role ARN is required");
            }

            const hasSourceCredentials = Boolean(
                form.accessKeyId?.trim() ||
                form.secretAccessKey?.trim() ||
                form.sessionToken?.trim()
            );

            if (
                hasSourceCredentials &&
                (
                    !form.accessKeyId?.trim() ||
                    !form.secretAccessKey?.trim()
                )
            ) {
                throw new Error("Both source access keys are required");
            }
        }

        if (showExpiration && expiration) {

            const timestamp = new Date(expiration).getTime();

            if (
                !Number.isFinite(timestamp) ||
                timestamp <= Date.now()
            ) {
                throw new Error(
                    "Credential expiration must be in the future"
                );
            }
        }
    };

    // ==================== BUILD REQUEST ====================

    const buildRequest = (): AwsAccountRequest => {

        const request: AwsAccountRequest = {
            accountName: form.accountName.trim(),
            authenticationType: form.authenticationType,
            defaultRegion: form.defaultRegion.trim(),
        };

        if (requiresKeys || assumeRole) {

            request.accessKeyId =
                form.accessKeyId?.trim() || undefined;

            request.secretAccessKey =
                form.secretAccessKey?.trim() || undefined;
        }

        if (temporary || assumeRole) {

            request.sessionToken =
                form.sessionToken?.trim() || undefined;
        }

        if (showExpiration && expiration) {

            request.credentialExpiresAt =
                new Date(expiration).toISOString();
        }

        if (assumeRole) {

            request.roleArn =
                form.roleArn?.trim() || undefined;

            request.externalId =
                form.externalId?.trim() || undefined;
        }

        return request;
    };

    // ==================== VERIFY ====================

    const verify = async () => {

        if (busy) return;

        try {

            setError(null);
            setIdentity(null);

            validate();

            setVerifying(true);

            const result = await awsCredentialApi.verify(
                buildRequest()
            );

            if (
                account &&
                result.accountNumber !== account.accountNumber
            ) {
                throw new Error(
                    "Credentials belong to another AWS account"
                );
            }

            setIdentity(result);

            toast.success("AWS credentials verified");

        } catch (exception) {

            const message =
                exception instanceof Error
                    ? exception.message
                    : "Credential verification failed";

            setIdentity(null);
            setError(message);

            toast.error(message);

        } finally {

            setVerifying(false);
        }
    };

    // ==================== SUBMIT ====================

    const submit = async () => {

        if (busy || !identity) return;

        try {

            setError(null);

            validate();

            setSubmitting(true);

            const request = buildRequest();

            if (account) {

                await awsCredentialApi.update(
                    account.id,
                    request
                );

            } else {

                await awsCredentialApi.register(request);
            }

            toast.success(
                account
                    ? "AWS account updated"
                    : "AWS account registered"
            );

            setForm(initialForm);
            setIdentity(null);
            setExpiration("");
            setShowSecret(false);
            setShowToken(false);

            onSuccess();
            onClose();

        } catch (exception) {

            const message =
                exception instanceof Error
                    ? exception.message
                    : "Unable to save AWS account";

            setError(message);

            toast.error(message);

        } finally {

            setSubmitting(false);
        }
    };

    // ==================== CLOSE ====================

    const handleClose = () => {

        if (busy) return;

        setForm(initialForm);
        setIdentity(null);
        setError(null);
        setExpiration("");
        setShowSecret(false);
        setShowToken(false);

        onClose();
    };

    // ==================== UI ====================

    return (
        <AppModal
            open={open}
            onClose={handleClose}
            busy={busy}
            width={620}
            height={680}
            title={
                account
                    ? "Edit AWS Account"
                    : "Register AWS Account"
            }
            description="Connect your AWS account to Cloud Manager."
            icon={<Cloud className="size-5" />}

            footer={
                <div className="min-w-0 space-y-3">

                    {/* VERIFICATION STATUS */}

                    <div
                        className="flex min-w-0 items-center gap-2 text-xs"
                        aria-live="polite"
                    >
                        {identity ? (
                            <>
                                <ShieldCheck className="size-4 shrink-0 text-emerald-600" />

                                <span className="min-w-0 break-all font-medium text-emerald-600">
                                    Verified · {identity.accountNumber}
                                </span>
                            </>
                        ) : verifying ? (
                            <>
                                <Loader2 className="size-4 shrink-0 animate-spin" />

                                <span className="text-muted-foreground">
                                    Verifying credentials...
                                </span>
                            </>
                        ) : (
                            <>
                                <ShieldAlert className="size-4 shrink-0 text-amber-500" />

                                <span className="text-muted-foreground">
                                    Verify credentials before saving.
                                </span>
                            </>
                        )}
                    </div>

                    {/* ACTION BUTTONS */}

                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns:
                                "repeat(auto-fit, minmax(min(100%, 145px), 1fr))",
                            gap: "8px",
                            width: "100%",
                            minWidth: 0,
                        }}
                    >
                        <Button
                            type="button"
                            variant="outline"
                            disabled={busy}
                            onClick={verify}
                            className="h-9 w-full min-w-0 gap-2 text-xs"
                        >
                            {verifying ? (
                                <Loader2 className="size-4 shrink-0 animate-spin" />
                            ) : (
                                <ShieldCheck className="size-4 shrink-0" />
                            )}

                            {verifying
                                ? "Verifying..."
                                : identity
                                    ? "Verified"
                                    : "Verify Credentials"}
                        </Button>

                        <Button
                            type="button"
                            variant="outline"
                            disabled={busy}
                            onClick={handleClose}
                            className="h-9 w-full min-w-0 text-xs"
                        >
                            Cancel
                        </Button>

                        <Button
                            type="button"
                            disabled={busy || !identity}
                            onClick={submit}
                            className="h-9 w-full min-w-0 gap-2 text-xs"
                        >
                            {submitting && (
                                <Loader2 className="size-4 shrink-0 animate-spin" />
                            )}

                            {submitting
                                ? "Saving..."
                                : account
                                    ? "Save Changes"
                                    : "Register Account"}
                        </Button>
                    </div>

                </div>
            }
        >

            <fieldset
                disabled={busy}
                className="min-w-0 space-y-4"
                style={{
                    minWidth: 0,
                    width: "100%",
                    margin: 0,
                    padding: 0,
                    border: 0,
                }}
            >

                {/* ACCOUNT INFORMATION */}

                <section className="min-w-0 space-y-3 rounded-lg border bg-card p-3">

                    <h3 className="flex items-center gap-2 text-sm font-semibold">
                        <Cloud className="size-4 text-muted-foreground" />
                        Account Information
                    </h3>

                    <div className="space-y-1.5">

                        <Label htmlFor="aws-account-name">
                            Account Name
                            <span className="text-destructive">*</span>
                        </Label>

                        <Input
                            id="aws-account-name"
                            value={form.accountName}
                            placeholder="My AWS Account"
                            className="h-9 min-w-0"
                            onChange={(event) =>
                                updateField(
                                    "accountName",
                                    event.target.value
                                )
                            }
                        />

                    </div>

                    <div
                        className="grid min-w-0 gap-3"
                        style={{
                            gridTemplateColumns:
                                "repeat(auto-fit, minmax(min(100%, 200px), 1fr))",
                        }}
                    >

                        <div className="min-w-0 space-y-1.5">

                            <Label htmlFor="aws-auth-type">
                                Authentication Type
                            </Label>

                            <select
                                id="aws-auth-type"
                                value={form.authenticationType}
                                onChange={(event) =>
                                    changeAuthentication(
                                        event.target.value as AwsAuthenticationType
                                    )
                                }
                                className="
                                    h-9 w-full min-w-0
                                    rounded-md border border-input
                                    bg-background px-3 text-sm
                                    outline-none
                                    focus:ring-2 focus:ring-ring/30
                                "
                            >
                                {authenticationOptions.map((option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </select>

                        </div>

                        <div className="min-w-0 space-y-1.5">

                            <Label htmlFor="aws-region">
                                Default Region
                            </Label>

                            <Input
                                id="aws-region"
                                value={form.defaultRegion}
                                placeholder="ap-south-1"
                                className="h-9 min-w-0 font-mono"
                                onChange={(event) =>
                                    updateField(
                                        "defaultRegion",
                                        event.target.value
                                    )
                                }
                            />

                        </div>

                    </div>

                </section>

                {/* AWS CREDENTIALS */}

                {(requiresKeys || assumeRole) && (

                    <section className="min-w-0 space-y-3 rounded-lg border bg-card p-3">

                        <h3 className="flex items-center gap-2 text-sm font-semibold">
                            <KeyRound className="size-4 text-muted-foreground" />
                            Authentication Credentials
                        </h3>

                        {assumeRole && (
                            <div className="flex items-start gap-2 rounded-md bg-blue-500/5 p-3">

                                <Info className="size-4 shrink-0 text-blue-600" />

                                <p className="text-xs text-muted-foreground">
                                    Source credentials are optional.
                                    The backend uses its default credential
                                    provider when source keys are omitted.
                                </p>

                            </div>
                        )}

                        {/* ACCESS KEY */}

                        <div className="min-w-0 space-y-1.5">

                            <Label htmlFor="aws-access-key">
                                Access Key ID
                                {requiresKeys && (
                                    <span className="text-destructive">*</span>
                                )}
                            </Label>

                            <Input
                                id="aws-access-key"
                                autoComplete="off"
                                spellCheck={false}
                                value={form.accessKeyId ?? ""}
                                placeholder="AKIA... or ASIA..."
                                className="h-9 w-full min-w-0 font-mono text-sm"
                                onChange={(event) =>
                                    updateField(
                                        "accessKeyId",
                                        event.target.value
                                    )
                                }
                            />

                        </div>

                        {/* SECRET KEY */}

                        <div className="min-w-0 space-y-1.5">

                            <Label htmlFor="aws-secret-key">
                                Secret Access Key
                                {requiresKeys && (
                                    <span className="text-destructive">*</span>
                                )}
                            </Label>

                            <div className="relative min-w-0">

                                <Input
                                    id="aws-secret-key"
                                    type={showSecret ? "text" : "password"}
                                    autoComplete="new-password"
                                    spellCheck={false}
                                    value={form.secretAccessKey ?? ""}
                                    placeholder="Enter secret access key"
                                    className="h-9 w-full min-w-0 pr-10 font-mono"
                                    onChange={(event) =>
                                        updateField(
                                            "secretAccessKey",
                                            event.target.value
                                        )
                                    }
                                />

                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label={
                                        showSecret
                                            ? "Hide secret key"
                                            : "Show secret key"
                                    }
                                    className="
                                        absolute right-1 top-1/2
                                        size-7 -translate-y-1/2
                                    "
                                    onClick={() =>
                                        setShowSecret((previous) => !previous)
                                    }
                                >
                                    {showSecret
                                        ? <EyeOff className="size-4" />
                                        : <Eye className="size-4" />}
                                </Button>

                            </div>

                        </div>

                        {/* SESSION TOKEN */}

                        {(temporary || assumeRole) && (

                            <div className="min-w-0 space-y-1.5">

                                <Label htmlFor="aws-session-token">
                                    Session Token

                                    {temporary ? (
                                        <span className="text-destructive">*</span>
                                    ) : (
                                        <span className="text-muted-foreground">
                                            (Optional)
                                        </span>
                                    )}
                                </Label>

                                <div className="relative min-w-0">

                                    <Input
                                        id="aws-session-token"
                                        type={showToken ? "text" : "password"}
                                        autoComplete="new-password"
                                        spellCheck={false}
                                        value={form.sessionToken ?? ""}
                                        placeholder="Paste AWS session token"
                                        className="h-9 w-full min-w-0 pr-10 font-mono text-xs"
                                        onChange={(event) =>
                                            updateField(
                                                "sessionToken",
                                                event.target.value
                                            )
                                        }
                                    />

                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        aria-label={
                                            showToken
                                                ? "Hide session token"
                                                : "Show session token"
                                        }
                                        className="
                                            absolute right-1 top-1/2
                                            size-7 -translate-y-1/2
                                        "
                                        onClick={() =>
                                            setShowToken((previous) => !previous)
                                        }
                                    >
                                        {showToken
                                            ? <EyeOff className="size-4" />
                                            : <Eye className="size-4" />}
                                    </Button>

                                </div>

                                <p className="text-[11px] text-muted-foreground">
                                    Temporary credentials expire and must be renewed.
                                </p>

                            </div>

                        )}

                        {/* EXPIRATION */}

                        {showExpiration && (

                            <div className="min-w-0 space-y-1.5">

                                <Label htmlFor="aws-expiration">
                                    Credential Expiration (Optional)
                                </Label>

                                <Input
                                    id="aws-expiration"
                                    type="datetime-local"
                                    value={expiration}
                                    className="h-9 w-full min-w-0"
                                    onChange={(event) => {

                                        setExpiration(event.target.value);
                                        setIdentity(null);
                                        setError(null);
                                    }}
                                />

                            </div>

                        )}

                    </section>

                )}

                {/* ASSUME ROLE */}

                {assumeRole && (

                    <section className="min-w-0 space-y-3 rounded-lg border bg-card p-3">

                        <h3 className="flex items-center gap-2 text-sm font-semibold">
                            <ShieldCheck className="size-4 text-muted-foreground" />
                            IAM Role Configuration
                        </h3>

                        <div className="min-w-0 space-y-1.5">

                            <Label htmlFor="aws-role-arn">
                                Role ARN
                                <span className="text-destructive">*</span>
                            </Label>

                            <Input
                                id="aws-role-arn"
                                value={form.roleArn ?? ""}
                                placeholder="arn:aws:iam::123456789012:role/CloudManagerRole"
                                className="h-9 w-full min-w-0 font-mono text-xs"
                                onChange={(event) =>
                                    updateField(
                                        "roleArn",
                                        event.target.value
                                    )
                                }
                            />

                        </div>

                        <div className="min-w-0 space-y-1.5">

                            <Label htmlFor="aws-external-id">
                                External ID (Optional)
                            </Label>

                            <Input
                                id="aws-external-id"
                                value={form.externalId ?? ""}
                                placeholder="External ID"
                                className="h-9 min-w-0"
                                onChange={(event) =>
                                    updateField(
                                        "externalId",
                                        event.target.value
                                    )
                                }
                            />

                        </div>

                    </section>

                )}

                {/* DEFAULT CREDENTIALS */}

                {defaultCredentials && (

                    <div className="flex min-w-0 items-start gap-3 rounded-lg border border-blue-500/20 bg-blue-500/5 p-3">

                        <Info className="size-4 shrink-0 text-blue-600" />

                        <div className="min-w-0 space-y-1">

                            <h3 className="text-sm font-semibold">
                                Default Credential Provider
                            </h3>

                            <p className="text-xs leading-relaxed text-muted-foreground">
                                AWS credentials are resolved from the Spring Boot
                                server environment, configured AWS profiles,
                                or attached IAM role.
                            </p>

                        </div>

                    </div>

                )}

            </fieldset>

            {/* VERIFICATION RESULT */}

            {identity && (

                <div className="mt-4 min-w-0 space-y-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">

                    <h3 className="flex items-center gap-2 text-sm font-semibold text-emerald-600">

                        <ShieldCheck className="size-4 shrink-0" />

                        Credentials Verified

                    </h3>

                    <div className="min-w-0 space-y-1">

                        <p className="text-xs text-muted-foreground">
                            AWS Account Number
                        </p>

                        <p className="break-all font-mono text-sm">
                            {identity.accountNumber}
                        </p>

                    </div>

                    <div className="min-w-0 space-y-1">

                        <p className="text-xs text-muted-foreground">
                            Principal ARN
                        </p>

                        <p className="break-all font-mono text-xs">
                            {identity.arn}
                        </p>

                    </div>

                </div>

            )}

            {/* ERROR */}

            {error && (

                <div
                    role="alert"
                    className="mt-4 flex min-w-0 items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/5 p-3"
                >

                    <ShieldAlert className="size-4 shrink-0 text-destructive" />

                    <p className="min-w-0 break-all text-xs text-destructive">
                        {error}
                    </p>

                </div>

            )}

        </AppModal>
    );
}