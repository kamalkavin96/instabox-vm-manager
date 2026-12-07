import { useEffect, useState } from "react";
import {
    FileJson,
    Loader2,
    ShieldCheck,
    Upload,
    Eye,
    EyeOff,
    X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import { gcpCredentialApi } from "../api/gcpCredentialApi";

import type {
    GcpAccount,
    GcpVerificationResponse,
} from "../types/gcpOrganization.types";

interface Props {
    open: boolean;
    account?: GcpAccount;
    onClose: () => void;
    onSuccess: () => void;
}

type LoadingAction = "verify" | "save" | "file" | null;

const MAX_FILE_SIZE = 65536;

export default function GcpAccountFormModal({
    open,
    account,
    onClose,
    onSuccess,
}: Props) {

    const [accountName, setAccountName] = useState("");
    const [credentialsJson, setCredentialsJson] = useState("");
    const [fileName, setFileName] = useState("");

    const [showCredentials, setShowCredentials] = useState(false);

    const [verification, setVerification] =
        useState<GcpVerificationResponse | null>(null);

    const [loading, setLoading] =
        useState<LoadingAction>(null);

    const isLoading = loading !== null;
    const isEdit = Boolean(account);

    // Reset form when modal opens or closes.

    useEffect(() => {

        setAccountName(
            open ? account?.accountName ?? "" : ""
        );

        setCredentialsJson("");
        setFileName("");
        setVerification(null);
        setShowCredentials(false);

    }, [open, account?.id, account?.accountName]);

    // Validate service account JSON.

    const parseCredentials = (content: string) => {

        if (!content.trim()) {
            throw new Error(
                "Service account JSON is required"
            );
        }

        let parsed;

        try {

            parsed = JSON.parse(content);

        } catch {

            throw new Error("Invalid JSON format");
        }

        if (
            parsed?.type !== "service_account" ||
            typeof parsed.private_key !== "string" ||
            !parsed.private_key.trim() ||
            typeof parsed.client_email !== "string" ||
            !parsed.client_email.trim() ||
            typeof parsed.project_id !== "string" ||
            !parsed.project_id.trim()
        ) {

            throw new Error(
                "Invalid Google service account credentials"
            );
        }

        return parsed;
    };

    // Handle JSON file upload.

    const handleFile = async (file?: File) => {

        if (!file || isLoading) return;

        if (!file.name.toLowerCase().endsWith(".json")) {

            toast.error("Please select a JSON file");

            return;
        }

        if (file.size > MAX_FILE_SIZE) {

            toast.error(
                "Credential file must not exceed 64 KB"
            );

            return;
        }

        setLoading("file");
        setVerification(null);

        try {

            const content = await file.text();

            const parsed = parseCredentials(content);

            setCredentialsJson(
                JSON.stringify(parsed, null, 2)
            );

            setFileName(file.name);
            setShowCredentials(false);

            toast.success("Credential file loaded");

        } catch (error) {

            setCredentialsJson("");
            setFileName("");
            setShowCredentials(false);

            toast.error(
                error instanceof Error
                    ? error.message
                    : "Unable to read credential file"
            );

        } finally {

            setLoading(null);
        }
    };

    // Clear uploaded or pasted credentials.

    const clearCredentials = () => {

        setCredentialsJson("");
        setFileName("");
        setVerification(null);
        setShowCredentials(false);
    };

    // Prepare API request.

    const getRequest = () => {

        const name = accountName.trim();

        if (!name) {

            throw new Error("Account name is required");
        }

        const parsed = parseCredentials(credentialsJson);

        const normalizedJson = JSON.stringify(parsed);

        if (normalizedJson.length > MAX_FILE_SIZE) {

            throw new Error(
                "Credential JSON exceeds the maximum allowed size"
            );
        }

        return {
            accountName: name,
            credentialsJson: normalizedJson,
        };
    };

    // Close modal.

    const handleClose = () => {

        if (isLoading) return;

        clearCredentials();

        onClose();
    };

    // Verify credentials.

    const verify = async () => {

        if (isLoading) return;

        setLoading("verify");
        setVerification(null);

        try {

            const request = getRequest();

            const result =
                await gcpCredentialApi.verify(request);

            if (!result.verified) {

                throw new Error(
                    "Credential verification failed"
                );
            }

            setVerification(result);

            toast.success("GCP credentials verified");

        } catch (error) {

            toast.error(
                error instanceof Error
                    ? error.message
                    : "Verification failed"
            );

        } finally {

            setLoading(null);
        }
    };

    // Register or update account.

    const save = async () => {

        if (isLoading) return;

        if (!verification?.verified) {

            toast.error(
                "Verify credentials before saving"
            );

            return;
        }

        setLoading("save");

        try {

            const request = getRequest();

            if (account) {

                await gcpCredentialApi.update(
                    account.id,
                    request
                );

            } else {

                await gcpCredentialApi.register(request);
            }

        } catch (error) {

            toast.error(
                error instanceof Error
                    ? error.message
                    : "Unable to save GCP account"
            );

            return;

        } finally {

            setLoading(null);
        }

        clearCredentials();

        toast.success(
            isEdit
                ? "GCP account updated successfully"
                : "GCP account registered successfully"
        );

        onSuccess();
        onClose();
    };

    return (

        <Dialog
            open={open}
            onOpenChange={(value) => {

                if (!value) {
                    handleClose();
                }
            }}
        >

            <DialogContent
                className="
                    !grid
                    !h-[85dvh]
                    !max-h-[85dvh]
                    !w-[calc(100%_-_2rem)]
                    !max-w-[650px]
                    !grid-rows-[auto_minmax(0,1fr)_auto]
                    !gap-0
                    !overflow-hidden
                    !p-0
                    min-w-0
                "
                onInteractOutside={(event) => {

                    event.preventDefault();
                }}
                onEscapeKeyDown={(event) => {

                    if (isLoading) {

                        event.preventDefault();
                    }
                }}
            >

                {/* ========================================
                    HEADER - ALWAYS VISIBLE
                ======================================== */}

                <DialogHeader
                    className="
                        min-w-0
                        border-b
                        bg-background
                        px-6
                        py-4
                        pr-12
                        text-left
                    "
                >

                    <DialogTitle className="text-lg font-semibold">

                        {isEdit
                            ? "Update GCP Credentials"
                            : "Register Google Cloud Account"}

                    </DialogTitle>

                    <DialogDescription className="text-sm">

                        Upload or paste your Google Cloud
                        service account JSON credentials.

                    </DialogDescription>

                </DialogHeader>

                {/* ========================================
                    BODY - ONLY SCROLLABLE SECTION
                ======================================== */}

                <div
                    className="
                        min-h-0
                        min-w-0
                        w-full
                        space-y-5
                        overflow-y-auto
                        overflow-x-hidden
                        overscroll-contain
                        px-6
                        py-5
                    "
                >

                    {/* Account Name */}

                    <div className="min-w-0 space-y-2">

                        <Label htmlFor="gcp-account-name">

                            Account Name

                            <span className="ml-1 text-destructive">
                                *
                            </span>

                        </Label>

                        <Input
                            id="gcp-account-name"
                            value={accountName}
                            maxLength={255}
                            disabled={isLoading}
                            placeholder="My Google Cloud Account"
                            className="w-full min-w-0"
                            onChange={(event) => {

                                setAccountName(
                                    event.target.value
                                );

                                setVerification(null);
                            }}
                        />

                    </div>

                    {/* Service Account JSON Upload */}

                    <div className="min-w-0 space-y-3">

                        <Label
                            htmlFor="gcp-credential-file"
                            className="flex items-center gap-2"
                        >

                            <FileJson className="size-4 shrink-0" />

                            Service Account JSON

                            <span className="text-destructive">
                                *
                            </span>

                        </Label>

                        <label
                            htmlFor="gcp-credential-file"
                            className={`
                                flex
                                w-full
                                min-w-0
                                flex-col
                                items-center
                                justify-center
                                gap-2
                                rounded-lg
                                border
                                border-dashed
                                bg-muted/30
                                px-4
                                py-5
                                text-center
                                transition-colors
                                ${
                                    isLoading
                                        ? "cursor-not-allowed opacity-50"
                                        : "cursor-pointer hover:border-primary hover:bg-muted/60"
                                }
                            `}
                        >

                            {loading === "file" ? (

                                <Loader2
                                    className="
                                        size-7
                                        animate-spin
                                        text-muted-foreground
                                    "
                                />

                            ) : (

                                <Upload
                                    className="
                                        size-7
                                        text-muted-foreground
                                    "
                                />

                            )}

                            <span className="text-sm font-medium">

                                {loading === "file"
                                    ? "Reading credential file..."
                                    : fileName
                                        ? "Click to replace JSON file"
                                        : "Click to upload JSON file"}

                            </span>

                            <span className="text-xs text-muted-foreground">

                                JSON files only · Maximum 64 KB

                            </span>

                            <input
                                id="gcp-credential-file"
                                type="file"
                                accept=".json,application/json"
                                className="sr-only"
                                disabled={isLoading}
                                onChange={(event) => {

                                    const file =
                                        event.target.files?.[0];

                                    event.target.value = "";

                                    void handleFile(file);
                                }}
                            />

                        </label>

                        {/* Uploaded File Information */}

                        {fileName && (

                            <div
                                className="
                                    flex
                                    w-full
                                    min-w-0
                                    items-center
                                    gap-3
                                    rounded-md
                                    border
                                    bg-muted/30
                                    p-3
                                "
                            >

                                <div
                                    className="
                                        shrink-0
                                        rounded-md
                                        bg-green-500/10
                                        p-2
                                    "
                                >

                                    <FileJson className="size-5 text-green-600" />

                                </div>

                                <div className="min-w-0 flex-1">

                                    <p
                                        className="truncate text-sm font-medium"
                                        title={fileName}
                                    >
                                        {fileName}
                                    </p>

                                    <p className="text-xs text-muted-foreground">

                                        JSON file loaded

                                    </p>

                                </div>

                                <ShieldCheck
                                    className="
                                        size-4
                                        shrink-0
                                        text-green-600
                                    "
                                />

                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="size-8 shrink-0"
                                    disabled={isLoading}
                                    onClick={clearCredentials}
                                    aria-label="Remove credential file"
                                >

                                    <X className="size-4" />

                                </Button>

                            </div>

                        )}

                    </div>

                    {/* Credential JSON Editor */}

                    <div className="min-w-0 space-y-2">

                        <div
                            className="
                                flex
                                min-w-0
                                items-center
                                justify-between
                                gap-2
                            "
                        >

                            <Label htmlFor="gcp-credentials-json">

                                Credential JSON

                            </Label>

                            {credentialsJson && (

                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    disabled={isLoading}
                                    className="shrink-0"
                                    onClick={() => {

                                        setShowCredentials(
                                            (value) => !value
                                        );
                                    }}
                                >

                                    {showCredentials ? (

                                        <EyeOff className="mr-2 size-4" />

                                    ) : (

                                        <Eye className="mr-2 size-4" />

                                    )}

                                    {showCredentials ? "Hide" : "Show"}

                                </Button>

                            )}

                        </div>

                        {!credentialsJson || showCredentials ? (

                            <Textarea
                                id="gcp-credentials-json"
                                value={credentialsJson}
                                disabled={isLoading}
                                maxLength={MAX_FILE_SIZE}
                                spellCheck={false}
                                autoComplete="off"
                                autoCorrect="off"
                                autoCapitalize="off"
                                wrap="off"
                                className="
                                    !h-[160px]
                                    !min-h-[160px]
                                    !max-h-[160px]
                                    !resize-none
                                    !overflow-auto
                                    ![field-sizing:fixed]
                                    w-full
                                    min-w-0
                                    max-w-full
                                    whitespace-pre
                                    font-mono
                                    text-xs
                                    leading-relaxed
                                "
                                placeholder="Paste service account JSON..."
                                onChange={(event) => {

                                    setCredentialsJson(
                                        event.target.value
                                    );

                                    setVerification(null);
                                    setFileName("");
                                    setShowCredentials(true);
                                }}
                            />

                        ) : (

                            <div
                                className="
                                    min-w-0
                                    rounded-md
                                    border
                                    bg-muted/30
                                    p-4
                                "
                            >

                                <div className="flex items-center gap-2">

                                    <ShieldCheck
                                        className="
                                            size-4
                                            shrink-0
                                            text-green-600
                                        "
                                    />

                                    <span className="text-sm font-medium">

                                        Credentials loaded

                                    </span>

                                </div>

                                <p
                                    className="
                                        mt-2
                                        text-xs
                                        text-muted-foreground
                                    "
                                >

                                    Credential contents are hidden.
                                    Click Show to view or edit the JSON.

                                </p>

                            </div>

                        )}

                    </div>

                    {/* Verification Result */}

                    {verification && (

                        <div
                            className="
                                w-full
                                min-w-0
                                space-y-4
                                rounded-lg
                                border
                                border-green-500/30
                                bg-green-500/5
                                p-4
                            "
                        >

                            <div
                                className="
                                    flex
                                    items-center
                                    gap-2
                                    font-medium
                                    text-green-600
                                "
                            >

                                <ShieldCheck className="size-5 shrink-0" />

                                Credentials verified

                            </div>

                            <div
                                className="
                                    grid
                                    min-w-0
                                    grid-cols-1
                                    gap-3
                                    text-sm
                                "
                            >

                                <div className="min-w-0">

                                    <p className="text-xs text-muted-foreground">

                                        Service Account Email

                                    </p>

                                    <p className="mt-1 break-all font-medium">

                                        {verification.clientEmail}

                                    </p>

                                </div>

                                <div className="min-w-0">

                                    <p className="text-xs text-muted-foreground">

                                        Home Project ID

                                    </p>

                                    <p className="mt-1 break-all font-medium">

                                        {verification.homeProjectId}

                                    </p>

                                </div>

                                <div className="min-w-0">

                                    <p className="text-xs text-muted-foreground">

                                        Organizations

                                    </p>

                                    <p className="mt-1 text-lg font-semibold">

                                        {verification.organizationCount}

                                    </p>

                                </div>

                            </div>

                            {verification.organizationCount === 0 && (

                                <div
                                    className="
                                        rounded-md
                                        border
                                        bg-background/60
                                        p-3
                                        text-xs
                                        leading-relaxed
                                        text-muted-foreground
                                    "
                                >

                                    No visible organizations.
                                    This account may contain
                                    standalone Google Cloud projects.

                                </div>

                            )}

                        </div>

                    )}

                </div>

                {/* ========================================
                    FOOTER - ALWAYS VISIBLE
                ======================================== */}

                <div
                    className="
                        z-10
                        flex
                        min-w-0
                        flex-wrap
                        items-center
                        justify-end
                        gap-2
                        border-t
                        bg-background
                        px-6
                        py-4
                    "
                >

                    <Button
                        type="button"
                        variant="outline"
                        className="shrink-0"
                        disabled={isLoading}
                        onClick={handleClose}
                    >

                        Cancel

                    </Button>

                    <Button
                        type="button"
                        variant="secondary"
                        className="shrink-0"
                        disabled={
                            isLoading ||
                            !accountName.trim() ||
                            !credentialsJson.trim()
                        }
                        onClick={verify}
                    >

                        {loading === "verify" && (

                            <Loader2
                                className="
                                    mr-2
                                    size-4
                                    animate-spin
                                "
                            />

                        )}

                        {loading === "verify"
                            ? "Verifying..."
                            : "Verify"}

                    </Button>

                    <Button
                        type="button"
                        className="shrink-0"
                        disabled={
                            isLoading ||
                            !verification?.verified
                        }
                        onClick={save}
                    >

                        {loading === "save" && (

                            <Loader2
                                className="
                                    mr-2
                                    size-4
                                    animate-spin
                                "
                            />

                        )}

                        {loading === "save"
                            ? "Saving..."
                            : isEdit
                                ? "Update"
                                : "Register"}

                    </Button>

                </div>

            </DialogContent>

        </Dialog>
    );
}