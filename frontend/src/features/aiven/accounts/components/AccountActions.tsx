import { useRef, useState } from "react";

import {
    MoreHorizontal,
    Eye,
    Pencil,
    Trash2,
} from "lucide-react";

import { Link } from "react-router-dom";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

import {
    AppConfirmDialog,
} from "@/components/common/AppConfirmDialog";

import {
    aivenPaths,
} from "../../constants/aiven.paths";

import {
    getAivenErrorMessage,
} from "../../utils/aivenError.utils";

import {
    useDeleteAivenAccountMutation,
} from "../services/aivenAccountApi";

import type {
    AivenAccount,
} from "../types/aivenAccount.types";


interface AccountActionsProps {

    account: AivenAccount;

    credentialId: number | null;

    onEdit: (account: AivenAccount) => void;

    onDeleted?: () => void;

    showDetails?: boolean;

}


export function AccountActions({
    account,
    credentialId,
    onEdit,
    onDeleted,
    showDetails = true,
}: AccountActionsProps) {

    const [deleteOpen, setDeleteOpen] =
        useState(false);

    const deleting = useRef(false);

    const [
        deleteAccount,
        { isLoading },
    ] = useDeleteAivenAccountMutation();


    async function handleDelete() {

        if (
            credentialId === null ||
            deleting.current
        ) return;

        deleting.current = true;

        try {

            await deleteAccount({

                credentialId,

                accountId: account.accountId,

            }).unwrap();

            toast.success(
                "Account deleted successfully",
            );

            setDeleteOpen(false);

            onDeleted?.();

        } catch (error) {

            toast.error(
                getAivenErrorMessage(error),
            );

        } finally {

            deleting.current = false;

        }

    }


    return (
        <>

            <DropdownMenu>

                <DropdownMenuTrigger asChild>

                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={isLoading}
                        aria-label={`Actions for ${account.accountName}`}
                    >
                        <MoreHorizontal className="size-4" />
                    </Button>

                </DropdownMenuTrigger>


                <DropdownMenuContent align="end">

                    {showDetails && (

                        <DropdownMenuItem asChild>

                            <Link
                                to={
                                    aivenPaths.accountDetails(
                                        account.accountId,
                                    )
                                }
                            >
                                <Eye className="size-4" />

                                View Details

                            </Link>

                        </DropdownMenuItem>

                    )}


                    <DropdownMenuItem
                        disabled={credentialId === null}
                        onSelect={() => onEdit(account)}
                    >
                        <Pencil className="size-4" />

                        Edit Account

                    </DropdownMenuItem>


                    <DropdownMenuSeparator />


                    <DropdownMenuItem
                        disabled={credentialId === null}
                        className="text-destructive"
                        onSelect={() => setDeleteOpen(true)}
                    >
                        <Trash2 className="size-4" />

                        Delete Account

                    </DropdownMenuItem>

                </DropdownMenuContent>

            </DropdownMenu>


            <AppConfirmDialog
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                title="Delete Account?"
                description={`Delete "${account.accountName}" from Aiven? This operation may affect associated resources and access.`}
                confirmLabel="Delete Account"
                destructive
                isLoading={isLoading}
                onConfirm={handleDelete}
            />

        </>
    );

}