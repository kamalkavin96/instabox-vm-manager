import { useEffect, useRef, useState } from "react";

import { useDispatch } from "react-redux";

import { useForm } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import {
    Eye,
    EyeOff,
    FileKey,
    Loader2,
    ShieldCheck,
    ShieldAlert,
    Upload,
    X,
} from "lucide-react";

import { toast } from "sonner";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
    Alert,
    AlertDescription,
    AlertTitle,
} from "@/components/ui/alert";

import {
    oracleTenancySchema,
    type OracleTenancyFormValues,
} from "../schemas/tenancy.schema";

import {
    oracleTenancyCredentialApi,
} from "../api/oracleTenancyCredentialApi";

import {
    oracleTenancyApi,
} from "../api/oracleTenancyApi";

import type {
    OracleTenancy,
    OracleTenancyCreateRequest,
} from "../types/tenancy.types";

import {
    ORACLE_REGIONS,
    getErrorMessage,
} from "../utils/tenancy.utils";

interface TenancyFormModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    tenancy?: OracleTenancy;
}

const getDefaultValues = (
    tenancy?: OracleTenancy,
): OracleTenancyFormValues => ({
    accountName: tenancy?.accountName ?? "",
    tenancyId: tenancy?.tenancyId ?? "",
    userId: tenancy?.userId ?? "",
    fingerprint: tenancy?.fingerprint ?? "",
    region: tenancy?.region ?? "ap-mumbai-1",
    privateKey: "",
    passphrase: "",
});

export default function TenancyFormModal({
    open,
    onOpenChange,
    tenancy,
}: TenancyFormModalProps) {

    const dispatch = useDispatch();

    const fileInputRef = useRef<HTMLInputElement>(null);

    const [fileName, setFileName] = useState("");

    const [showPrivateKey, setShowPrivateKey] = useState(false);

    const [showPassphrase, setShowPassphrase] = useState(false);

    const [verifying, setVerifying] = useState(false);

    const [verification, setVerification] = useState<{
        success: boolean;
        message: string;
    } | null>(null);

    const [verifiedValues, setVerifiedValues] =
        useState<OracleTenancyFormValues | null>(null);

    const isEdit = Boolean(tenancy);

    const {
        register,
        reset,
        setValue,
        getValues,
        watch,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<OracleTenancyFormValues>({
        resolver: zodResolver(oracleTenancySchema),
        defaultValues: getDefaultValues(tenancy),
    });

    const privateKey = watch("privateKey");

    const busy = isSubmitting || verifying;

    useEffect(() => {

        reset(getDefaultValues(tenancy));

        setVerification(null);
        setVerifiedValues(null);
        setFileName("");
        setShowPrivateKey(false);
        setShowPassphrase(false);

    }, [open, tenancy, reset]);

    useEffect(() => {

        const subscription = watch(() => {
            setVerification(null);
            setVerifiedValues(null);
        });

        return () => subscription.unsubscribe();

    }, [watch]);

    function buildRequest(
        values: OracleTenancyFormValues,
    ): OracleTenancyCreateRequest {

        return {
            accountName: values.accountName,
            tenancyId: values.tenancyId,
            userId: values.userId,
            fingerprint: values.fingerprint,
            region: values.region,
            privateKey: values.privateKey
                .replace(/\\n/g, "\n")
                .trim(),
            passphrase: values.passphrase || null,
        };
    }

    async function handleFileUpload(
        file?: File,
    ) {

        if (!file) return;

        if (file.size > 32768) {
            toast.error("Private key file exceeds 32 KB");
            return;
        }

        try {

            const content = await file.text();

            setValue("privateKey", content, {
                shouldValidate: true,
                shouldDirty: true,
            });

            setFileName(file.name);

        } catch {

            toast.error("Unable to read private key file");

        } finally {

            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        }
    }

    const handleVerify = handleSubmit(async (values) => {

        setVerifying(true);
        setVerification(null);
        setVerifiedValues(null);

        try {

            const result =
                await oracleTenancyCredentialApi.verify(
                    buildRequest(values),
                );

            setVerification({
                success: result.verified,
                message: result.message,
            });

            if (result.verified) {
                setVerifiedValues({ ...values });
                toast.success("Oracle credentials verified");
            }

        } catch (error) {

            setVerification({
                success: false,
                message: getErrorMessage(
                    error,
                    "Credential verification failed",
                ),
            });

        } finally {

            setVerifying(false);
        }
    });

    const onSubmit = handleSubmit(async (values) => {

        if (
            !verifiedValues ||
            JSON.stringify(verifiedValues) !== JSON.stringify(values)
        ) {
            toast.error("Verify the current credentials first");
            return;
        }

        try {

            const request = buildRequest(values);

            if (tenancy) {

                const {
                    tenancyId,
                    ...updateRequest
                } = request;

                await oracleTenancyCredentialApi.update(
                    tenancyId,
                    updateRequest,
                );

            } else {

                await oracleTenancyCredentialApi.create(request);
            }

            dispatch(
                oracleTenancyApi.util.invalidateTags([
                    { type: "OracleTenancy", id: "LIST" },
                    {
                        type: "OracleTenancy",
                        id: values.tenancyId,
                    },
                ]),
            );

            toast.success(
                isEdit
                    ? "Tenancy credentials updated"
                    : "Oracle tenancy registered",
            );

            reset(getDefaultValues());

            setVerifiedValues(null);
            setVerification(null);
            setFileName("");

            onOpenChange(false);

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to save tenancy",
                ),
            );
        }
    });

    function closeModal(nextOpen: boolean) {

        if (busy) return;

        if (!nextOpen) {

            reset(getDefaultValues());
            setVerification(null);
            setVerifiedValues(null);
            setFileName("");
        }

        onOpenChange(nextOpen);
    }

    const currentlyVerified =
        verification?.success === true &&
        verifiedValues !== null &&
        JSON.stringify(verifiedValues) ===
            JSON.stringify(getValues());

    return (
        <Dialog
            open={open}
            onOpenChange={closeModal}
        >
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">

                <DialogHeader>
                    <DialogTitle>
                        {isEdit
                            ? "Update Oracle Tenancy"
                            : "Register Oracle Tenancy"}
                    </DialogTitle>

                    <DialogDescription>
                        Connect your Oracle Cloud account using
                        API signing credentials.
                    </DialogDescription>
                </DialogHeader>

                <form
                    onSubmit={onSubmit}
                    className="space-y-5"
                >
                    <fieldset
                        disabled={busy}
                        className="space-y-5"
                    >
                        <div className="space-y-2">
                            <Label htmlFor="accountName">
                                Account Name
                            </Label>

                            <Input
                                id="accountName"
                                placeholder="Oracle Personal Account"
                                {...register("accountName")}
                            />

                            <FieldError
                                message={errors.accountName?.message}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="tenancyId">
                                Tenancy OCID
                            </Label>

                            <Input
                                id="tenancyId"
                                readOnly={isEdit}
                                placeholder="ocid1.tenancy.oc1.."
                                {...register("tenancyId")}
                            />

                            <FieldError
                                message={errors.tenancyId?.message}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="userId">
                                User OCID
                            </Label>

                            <Input
                                id="userId"
                                placeholder="ocid1.user.oc1.."
                                {...register("userId")}
                            />

                            <FieldError
                                message={errors.userId?.message}
                            />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">

                            <div className="space-y-2">
                                <Label htmlFor="fingerprint">
                                    Fingerprint
                                </Label>

                                <Input
                                    id="fingerprint"
                                    className="font-mono text-xs"
                                    placeholder="aa:bb:cc:dd:..."
                                    {...register("fingerprint")}
                                />

                                <FieldError
                                    message={errors.fingerprint?.message}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="region">
                                    Default Region
                                </Label>

                                <Input
                                    id="region"
                                    list="oracle-region-options"
                                    placeholder="ap-mumbai-1"
                                    {...register("region")}
                                />

                                <datalist id="oracle-region-options">
                                    {ORACLE_REGIONS.map((region) => (
                                        <option
                                            key={region.value}
                                            value={region.value}
                                        >
                                            {region.label}
                                        </option>
                                    ))}
                                </datalist>

                                <FieldError
                                    message={errors.region?.message}
                                />
                            </div>

                        </div>

                        {/* PEM Private Key */}

                        <div className="space-y-3">

                            <div className="flex items-center justify-between">
                                <Label htmlFor="privateKey">
                                    Private Key (PEM)
                                </Label>

                                <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    onClick={() =>
                                        setShowPrivateKey(
                                            (previous) => !previous,
                                        )
                                    }
                                >
                                    {showPrivateKey
                                        ? <EyeOff className="size-4" />
                                        : <Eye className="size-4" />}

                                    {showPrivateKey ? "Hide" : "Show"}
                                </Button>
                            </div>

                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".pem,.key"
                                className="hidden"
                                onChange={(event) =>
                                    void handleFileUpload(
                                        event.target.files?.[0],
                                    )
                                }
                            />

                            <div className="rounded-lg border border-dashed p-4">

                                <div className="flex items-center gap-3">

                                    <FileKey className="size-8 text-muted-foreground" />

                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium">
                                            {fileName || "Upload PEM file"}
                                        </p>

                                        <p className="text-xs text-muted-foreground">
                                            RSA private key · Maximum 32 KB
                                        </p>
                                    </div>

                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            fileInputRef.current?.click()
                                        }
                                    >
                                        <Upload className="size-4" />
                                        Upload
                                    </Button>

                                </div>

                            </div>

                            {showPrivateKey || !privateKey ? (

                                <Textarea
                                    id="privateKey"
                                    rows={6}
                                    autoComplete="off"
                                    spellCheck={false}
                                    className="font-mono text-xs"
                                    placeholder={
                                        "-----BEGIN PRIVATE KEY-----\n" +
                                        "Paste private key here\n" +
                                        "-----END PRIVATE KEY-----"
                                    }
                                    {...register("privateKey")}
                                />

                            ) : (

                                <div className="flex items-center justify-between rounded-md border bg-muted/30 p-3">

                                    <span className="text-sm text-muted-foreground">
                                        Private key loaded · {privateKey.length} characters
                                    </span>

                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        aria-label="Clear private key"
                                        onClick={() => {

                                            setValue("privateKey", "", {
                                                shouldValidate: true,
                                            });

                                            setFileName("");
                                        }}
                                    >
                                        <X className="size-4" />
                                    </Button>

                                </div>

                            )}

                            <FieldError
                                message={errors.privateKey?.message}
                            />

                        </div>

                        {/* Optional passphrase */}

                        <div className="space-y-2">

                            <Label htmlFor="passphrase">
                                Private Key Passphrase (Optional)
                            </Label>

                            <div className="relative">

                                <Input
                                    id="passphrase"
                                    type={
                                        showPassphrase
                                            ? "text"
                                            : "password"
                                    }
                                    autoComplete="new-password"
                                    className="pr-10"
                                    placeholder="Only for encrypted PEM keys"
                                    {...register("passphrase")}
                                />

                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="absolute right-0 top-0"
                                    aria-label="Toggle passphrase visibility"
                                    onClick={() =>
                                        setShowPassphrase(
                                            (previous) => !previous,
                                        )
                                    }
                                >
                                    {showPassphrase
                                        ? <EyeOff className="size-4" />
                                        : <Eye className="size-4" />}
                                </Button>

                            </div>

                            <FieldError
                                message={errors.passphrase?.message}
                            />

                        </div>

                    </fieldset>

                    {verification && (

                        <Alert
                            variant={
                                verification.success
                                    ? "default"
                                    : "destructive"
                            }
                        >
                            {verification.success
                                ? <ShieldCheck className="size-4" />
                                : <ShieldAlert className="size-4" />}

                            <AlertTitle>
                                {verification.success
                                    ? "Verification successful"
                                    : "Verification failed"}
                            </AlertTitle>

                            <AlertDescription>
                                {verification.message}
                            </AlertDescription>
                        </Alert>

                    )}

                    <div className="rounded-md bg-muted/50 p-3 text-xs text-muted-foreground">
                        Your private key is sent to the backend for
                        authentication and encrypted storage.
                        It is not saved in Redux or browser local storage.
                    </div>

                    <DialogFooter className="gap-2">

                        <Button
                            type="button"
                            variant="outline"
                            disabled={busy}
                            onClick={() => closeModal(false)}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="button"
                            variant="secondary"
                            disabled={busy}
                            onClick={() => void handleVerify()}
                        >
                            {verifying
                                ? <Loader2 className="size-4 animate-spin" />
                                : <ShieldCheck className="size-4" />}

                            Verify Credentials
                        </Button>

                        <Button
                            type="submit"
                            disabled={busy || !currentlyVerified}
                        >
                            {isSubmitting && (
                                <Loader2 className="size-4 animate-spin" />
                            )}

                            {isEdit ? "Update" : "Register Tenancy"}
                        </Button>

                    </DialogFooter>

                </form>

            </DialogContent>
        </Dialog>
    );
}

function FieldError({
    message,
}: {
    message?: string;
}) {

    if (!message) return null;

    return (
        <p className="text-xs text-destructive">
            {message}
        </p>
    );
}