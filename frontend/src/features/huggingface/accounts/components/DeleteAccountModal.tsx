import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
    AlertDialog,
    AlertDialogContent,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogCancel,
} from "@/components/ui/alert-dialog";

import { Button } from "@/components/ui/button";

import { useDeleteHuggingFaceAccountMutation } from "../api/huggingFaceAccountApi";
import type { HuggingFaceAccount } from "../types/account.types";

interface Props {
    account: HuggingFaceAccount | null;
    onClose: () => void;
}

export default function DeleteAccountModal({
    account,
    onClose,
}: Props) {

    const [deleteAccount, { isLoading }] =
        useDeleteHuggingFaceAccountMutation();

    const handleDelete = async () => {
        if (!account) return;

        try {
            await deleteAccount(account.accountId).unwrap();

            toast.success("Account removed successfully");

            onClose();

        } catch {
            toast.error("Failed to remove account");
        }
    };

    return (
        <AlertDialog
            open={Boolean(account)}
            onOpenChange={(open) => {
                if (!open && !isLoading) {
                    onClose();
                }
            }}
        >
            <AlertDialogContent>

                <AlertDialogHeader>
                    <AlertDialogTitle>
                        Remove Hugging Face Account?
                    </AlertDialogTitle>

                    <AlertDialogDescription>
                        Remove <strong>{account?.name}</strong> from
                        Cloud Manager. Your actual Hugging Face account,
                        buckets, models and datasets will not be deleted.
                    </AlertDialogDescription>
                </AlertDialogHeader>

                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isLoading}>
                        Cancel
                    </AlertDialogCancel>

                    <Button
                        variant="destructive"
                        disabled={isLoading}
                        onClick={handleDelete}
                    >
                        {isLoading ? (
                            <Loader2 className="size-4 animate-spin" />
                        ) : (
                            <Trash2 className="size-4" />
                        )}

                        {isLoading ? "Removing..." : "Remove Account"}
                    </Button>
                </AlertDialogFooter>

            </AlertDialogContent>
        </AlertDialog>
    );
}