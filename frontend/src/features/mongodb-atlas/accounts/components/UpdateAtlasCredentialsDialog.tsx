import { useEffect, useRef, useState } from "react";

import {
    KeyRound,
    Loader2,
    ShieldAlert,
} from "lucide-react";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";

import {
    Alert,
    AlertTitle,
    AlertDescription,
} from "@/components/ui/alert";

import AtlasAccountCredentialsForm from "./AtlasAccountCredentialsForm";

import { useAtlasAccountForm } from "../hooks/useAtlasAccountForm";

import type {
    AtlasAccountResponse,
    AtlasUpdateCredentialsRequest,
} from "../types/atlasAccount.types";

interface UpdateAtlasCredentialsDialogProps {
    open: boolean;
    account: AtlasAccountResponse;
    isSaving?: boolean;
    error?: string | null;
    onOpenChange: (open: boolean) => void;
    onSave: (
        request: AtlasUpdateCredentialsRequest,
    ) => Promise<boolean>;
}

export default function UpdateAtlasCredentialsDialog({
    open,
    account,
    isSaving = false,
    error,
    onOpenChange,
    onSave,
}: UpdateAtlasCredentialsDialogProps) {

    const form = useAtlasAccountForm();

    const submittingRef = useRef(false);

    const [validationError, setValidationError] =
        useState<string | null>(null);

    useEffect(() => {

        if (open) {

            form.reset();

            form.setAuthType(account.authType);

            form.setField(
                "accountName",
                account.accountName,
            );

            setValidationError(null);

        }

    }, [open, account.id, account.authType]);

    const handleClose = () => {

        if (isSaving || submittingRef.current) {
            return;
        }

        form.clearCredentials();
        form.reset();

        setValidationError(null);

        onOpenChange(false);
    };

    const handleSubmit = async (
        event: React.FormEvent<HTMLFormElement>,
    ) => {

        event.preventDefault();

        if (isSaving || submittingRef.current) {
            return;
        }

        setValidationError(null);

        const values = form.values;

        let request: AtlasUpdateCredentialsRequest;

        if (values.authType === "API_KEY") {

            if (
                !values.publicKey.trim()
                || !values.privateKey.trim()
            ) {

                setValidationError(
                    "Public key and private key are required.",
                );

                return;
            }

            request = {
                authType: "API_KEY",
                publicKey: values.publicKey.trim(),
                privateKey: values.privateKey.trim(),
            };

        } else {

            if (
                !values.clientId.trim()
                || !values.clientSecret.trim()
            ) {

                setValidationError(
                    "Client ID and client secret are required.",
                );

                return;
            }

            request = {
                authType: "SERVICE_ACCOUNT",
                clientId: values.clientId.trim(),
                clientSecret: values.clientSecret.trim(),
            };
        }

        submittingRef.current = true;

        try {

            const success = await onSave(request);

            form.clearCredentials();

            if (success) {

                form.reset();
                onOpenChange(false);

            }

        } finally {

            submittingRef.current = false;

        }
    };

    return (
        <Dialog
            open={open}
            onOpenChange={nextOpen => {
                if (!nextOpen) {
                    handleClose();
                }
            }}
        >

            <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">

                <DialogHeader>

                    <DialogTitle>
                        Update Authentication Credentials
                    </DialogTitle>

                    <DialogDescription>
                        Replace the credentials used to access
                        MongoDB Atlas Administration APIs.
                    </DialogDescription>

                </DialogHeader>

                <form
                    className="space-y-5"
                    onSubmit={handleSubmit}
                >

                    <Alert className="border-yellow-500/30 bg-yellow-500/5">

                        <ShieldAlert className="size-4" />

                        <AlertTitle>
                            Full credential replacement
                        </AlertTitle>

                        <AlertDescription>

                            Existing credentials cannot be retrieved
                            from this dialog. Enter the complete new
                            credential pair.

                        </AlertDescription>

                    </Alert>

                    <AtlasAccountCredentialsForm
                        values={form.values}
                        errors={form.errors}
                        disabled={isSaving}
                        onAuthTypeChange={form.setAuthType}
                        onFieldChange={form.setField}
                    />

                    {(validationError || error) && (
                        <Alert variant="destructive">

                            <AlertDescription>
                                {validationError || error}
                            </AlertDescription>

                        </Alert>
                    )}

                    <DialogFooter>

                        <Button
                            type="button"
                            variant="outline"
                            disabled={isSaving}
                            onClick={handleClose}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="submit"
                            disabled={isSaving}
                        >

                            {isSaving ? (
                                <Loader2 className="mr-2 size-4 animate-spin" />
                            ) : (
                                <KeyRound className="mr-2 size-4" />
                            )}

                            {isSaving
                                ? "Updating..."
                                : "Update Credentials"}

                        </Button>

                    </DialogFooter>

                </form>

            </DialogContent>

        </Dialog>
    );
}
