import { useRef, useState } from "react";

import {
    Trash2,
    TriangleAlert,
    Loader2,
} from "lucide-react";

import { toast } from "sonner";

import AppModal from "@/components/common/AppModal";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    useDeleteAivenAccountMutation,
} from "../services/aivenAccountApi";

import type {
    AivenAccount,
} from "../types/aivenAccount.types";


interface DeleteAccountDialogProps {

    open: boolean;

    account: AivenAccount;

    onClose: () => void;

    onDeleted: () => void;

}


export function DeleteAccountDialog({
    open,
    account,
    onClose,
    onDeleted,
}: DeleteAccountDialogProps) {

    const [confirmation, setConfirmation] = useState("");

    const submitting = useRef(false);


    const [
        deleteAccount,
        { isLoading: busy },
    ] = useDeleteAivenAccountMutation();


    const confirmed = confirmation === "DELETE";


    function handleClose() {

        if (submitting.current) return;

        setConfirmation("");

        onClose();

    }


    async function handleDelete() {

        if (!confirmed || submitting.current) return;

        submitting.current = true;

        try {

            await deleteAccount(account.userId).unwrap();

            toast.success("Account deleted successfully");

            setConfirmation("");

            onDeleted();

        } catch (error) {

            const response = error as {
                data?: {
                    message?: string;
                };
            };

            toast.error(
                response?.data?.message
                || "Unable to delete account",
            );

        } finally {

            submitting.current = false;

        }

    }


    return (

        <AppModal
            open={open}
            onClose={handleClose}
            title="Delete Account"
            description={
                account.realName
                || account.email
                || account.userId
            }
            icon={<Trash2 className="size-5 text-destructive" />}
            busy={busy}
            width={500}
            height={390}
            footer={

                <div className="flex justify-end gap-2">

                    <Button
                        variant="outline"
                        disabled={busy}
                        onClick={handleClose}
                    >

                        Cancel

                    </Button>


                    <Button
                        variant="destructive"
                        disabled={busy || !confirmed}
                        onClick={handleDelete}
                    >

                        {busy ? (

                            <Loader2 className="size-4 animate-spin" />

                        ) : (

                            <Trash2 className="size-4" />

                        )}

                        {busy ? "Deleting..." : "Delete Account"}

                    </Button>

                </div>

            }
        >

            <div className="space-y-4">

                <div className="
                    flex items-start gap-3
                    rounded-md border
                    border-red-500/20
                    bg-red-500/5 p-3
                ">

                    <TriangleAlert className="
                        mt-0.5 size-5 shrink-0
                        text-red-600 dark:text-red-400
                    " />


                    <div className="space-y-2">

                        <p className="text-sm font-semibold">

                            This action cannot be undone locally.

                        </p>

                        <p className="text-xs text-muted-foreground">

                            The account, stored API token and its
                            account-organization mappings will be removed.

                        </p>

                        <p className="text-xs text-muted-foreground">

                            Organizations, projects and services that are
                            not shared with another registered account
                            will also be removed.

                        </p>

                    </div>

                </div>


                <p className="text-xs text-muted-foreground">

                    This operation does not delete any resources
                    from Aiven Cloud.

                </p>


                <div className="space-y-2">

                    <Label htmlFor="delete-account-confirmation">

                        Type DELETE to confirm

                    </Label>


                    <Input
                        id="delete-account-confirmation"
                        value={confirmation}
                        disabled={busy}
                        placeholder="DELETE"
                        autoComplete="off"
                        onChange={(event) =>
                            setConfirmation(event.target.value)
                        }
                    />

                </div>

            </div>

        </AppModal>

    );

}