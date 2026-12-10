import { useRef, useState } from "react";

import {
    MoreHorizontal,
    Pencil,
    ShieldCheck,
    Trash2,
    Check,
    Eye,
} from "lucide-react";

import { Link } from "react-router-dom";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
    AppConfirmDialog,
} from "@/components/common/AppConfirmDialog";

import {
    aivenPaths,
} from "../../constants/aiven.paths";

import {
    useAivenCredential,
} from "../../hooks/useAivenCredential";

import {
    getAivenErrorMessage,
} from "../../utils/aivenError.utils";

import {
    useDeleteAivenCredentialMutation,
    useValidateAivenCredentialMutation,
} from "../services/aivenCredentialApi";

import type {
    AivenCredential,
} from "../types/aivenCredential.types";

import {
    isCredentialUsable,
} from "./CredentialStatusBadge";


interface CredentialActionsProps {
    credential: AivenCredential;
    onEdit: (credential: AivenCredential) => void;
    showDetails?: boolean;
    onDeleted?: () => void;
}


export function CredentialActions({
    credential,
    onEdit,
    showDetails = true,
    onDeleted,
}: CredentialActionsProps) {

    const [deleteOpen, setDeleteOpen] =
        useState(false);

    const operationRunning = useRef(false);

    const {
        credentialId,
        selectCredential,
        clearCredential,
    } = useAivenCredential();

    const [
        deleteCredential,
        { isLoading: isDeleting },
    ] = useDeleteAivenCredentialMutation();

    const [
        validateCredential,
        { isLoading: isValidating },
    ] = useValidateAivenCredentialMutation();

    const busy = isDeleting || isValidating;


    async function handleValidate() {

        if (operationRunning.current) return;

        operationRunning.current = true;

        try {

            await validateCredential(
                credential.id,
            ).unwrap();

            toast.success(
                "Credential validated successfully",
            );

        } catch (error) {

            toast.error(
                getAivenErrorMessage(error),
            );

        } finally {

            operationRunning.current = false;

        }

    }


    async function handleDelete() {

        if (operationRunning.current) return;

        operationRunning.current = true;

        try {

            await deleteCredential(
                credential.id,
            ).unwrap();

            if (credentialId === credential.id) {
                clearCredential();
            }

            setDeleteOpen(false);

            toast.success(
                "Credential deleted successfully",
            );

            onDeleted?.();

        } catch (error) {

            toast.error(
                getAivenErrorMessage(error),
            );

        } finally {

            operationRunning.current = false;

        }

    }


    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        variant="ghost"
                        size="icon"
                        disabled={busy}
                        aria-label={`Actions for ${credential.name}`}
                    >
                        <MoreHorizontal className="size-4" />
                    </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent align="end">

                    {showDetails && (
                        <DropdownMenuItem asChild>
                            <Link
                                to={aivenPaths.credentialDetails(
                                    credential.id,
                                )}
                            >
                                <Eye className="size-4" />
                                View Details
                            </Link>
                        </DropdownMenuItem>
                    )}

                    <DropdownMenuItem
                        disabled={
                            !isCredentialUsable(credential) ||
                            credentialId === credential.id
                        }
                        onSelect={() => {
                            selectCredential(credential.id);
                            toast.success("Credential selected");
                        }}
                    >
                        <Check className="size-4" />
                        Select Credential
                    </DropdownMenuItem>

                    <DropdownMenuItem
                        disabled={
                            !credential.enabled ||
                            (
                                credential.expiresAt !== null &&
                                Date.parse(
                                    credential.expiresAt,
                                ) <= Date.now()
                            )
                        }
                        onSelect={handleValidate}
                    >
                        <ShieldCheck className="size-4" />
                        Validate
                    </DropdownMenuItem>

                    <DropdownMenuItem
                        onSelect={() => onEdit(credential)}
                    >
                        <Pencil className="size-4" />
                        Edit
                    </DropdownMenuItem>

                    <DropdownMenuSeparator />

                    <DropdownMenuItem
                        className="text-destructive"
                        onSelect={() => setDeleteOpen(true)}
                    >
                        <Trash2 className="size-4" />
                        Delete
                    </DropdownMenuItem>

                </DropdownMenuContent>
            </DropdownMenu>

            <AppConfirmDialog
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                title="Delete Credential?"
                description={`Delete "${credential.name}"? Resources associated with this credential may no longer be accessible through it.`}
                confirmLabel="Delete Credential"
                destructive
                isLoading={isDeleting}
                onConfirm={handleDelete}
            />
        </>
    );

}