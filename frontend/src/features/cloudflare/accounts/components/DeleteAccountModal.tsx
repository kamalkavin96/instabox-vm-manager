import { useState } from "react";

import {
    AlertTriangle,
    Loader2,
    Trash2,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    AlertDialog,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import {
    useDeleteCloudflareAccountMutation,
} from "../api/cloudflareAccountApi";

import type {
    CloudflareAccount,
} from "../types/account.types";

import { getErrorMessage } from "../utils/account.utils";

interface DeleteAccountModalProps {
    account: CloudflareAccount;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onDeleted?: () => void;
}

export function DeleteAccountModal({
    account,
    open,
    onOpenChange,
    onDeleted,
}: DeleteAccountModalProps) {

    const [confirmation, setConfirmation] = useState("");

    const [
        deleteAccount,
        { isLoading },
    ] = useDeleteCloudflareAccountMutation();

    const confirmed = confirmation === account.name;

    const handleClose = () => {
        if (isLoading) return;

        setConfirmation("");
        onOpenChange(false);
    };

    const handleDelete = async () => {
        if (!confirmed) return;

        try {
            await deleteAccount(account.accountId).unwrap();

            toast.success("Account removed successfully");

            setConfirmation("");
            onOpenChange(false);
            onDeleted?.();

        } catch (error) {
            toast.error(
                getErrorMessage(
                    error,
                    "Failed to remove account"
                )
            );
        }
    };

    return (
        <AlertDialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (!nextOpen) handleClose();
            }}
        >
            <AlertDialogContent>

                <AlertDialogHeader>

                    <AlertDialogTitle className="flex items-center gap-2">
                        <AlertTriangle className="size-5 text-destructive" />

                        Remove Cloudflare Account
                    </AlertDialogTitle>

                    <AlertDialogDescription>
                        Remove {account.name} from Cloud Manager?
                    </AlertDialogDescription>

                </AlertDialogHeader>

                <div className="space-y-4">

                    <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4">

                        <p className="text-sm font-medium">
                            Local data that will be removed:
                        </p>

                        <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-muted-foreground">
                            <li>Account registration and stored token</li>
                            <li>Synchronized Workers</li>
                            <li>Synchronized Tunnels</li>
                            <li>Synchronized Zones</li>
                            <li>Synchronized DNS records</li>
                        </ul>

                        <p className="mt-3 text-xs font-medium">
                            Actual Cloudflare resources will not be deleted.
                        </p>

                    </div>

                    <div className="space-y-2">

                        <Label htmlFor="delete-account-confirmation">
                            Type "{account.name}" to confirm
                        </Label>

                        <Input
                            id="delete-account-confirmation"
                            value={confirmation}
                            onChange={(event) =>
                                setConfirmation(event.target.value)
                            }
                            disabled={isLoading}
                            autoComplete="off"
                        />

                    </div>

                </div>

                <AlertDialogFooter>

                    <Button
                        variant="outline"
                        disabled={isLoading}
                        onClick={handleClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        variant="destructive"
                        disabled={!confirmed || isLoading}
                        onClick={handleDelete}
                    >
                        {isLoading ? (
                            <Loader2 className="size-4 animate-spin" />
                        ) : (
                            <Trash2 className="size-4" />
                        )}

                        Remove Account
                    </Button>

                </AlertDialogFooter>

            </AlertDialogContent>
        </AlertDialog>
    );
}