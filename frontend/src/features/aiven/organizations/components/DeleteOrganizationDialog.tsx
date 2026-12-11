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
    useDeleteAivenOrganizationMutation,
} from "../services/aivenOrganizationApi";

import type {
    AivenOrganization,
} from "../types/aivenOrganization.types";


interface DeleteOrganizationDialogProps {
    open: boolean;
    organization: AivenOrganization;
    onClose: () => void;
    onDeleted?: () => void;
}


export function DeleteOrganizationDialog({
    open,
    organization,
    onClose,
    onDeleted,
}: DeleteOrganizationDialogProps) {

    const [confirmation, setConfirmation] = useState("");

    const submitting = useRef(false);


    const [
        deleteOrganization,
        { isLoading: busy },
    ] = useDeleteAivenOrganizationMutation();


    const confirmed = confirmation === "DELETE";


    function handleClose() {

        if (submitting.current) return;

        setConfirmation("");

        if (onDeleted) {
            onDeleted();
        } else {
            onClose();
        }

    }


    async function handleDelete() {

        if (!confirmed || submitting.current) return;

        submitting.current = true;

        try {

            await deleteOrganization(
                organization.organizationId,
            ).unwrap();

            toast.success(
                "Organization deleted successfully",
            );

            setConfirmation("");

            onClose();

        } catch (error) {

            const response = error as {

                data?: {
                    message?: string;
                };

            };

            toast.error(
                response?.data?.message
                || "Unable to delete organization",
            );

        } finally {

            submitting.current = false;

        }

    }


    return (

        <AppModal

            open={open}

            onClose={handleClose}

            title="Delete Organization"

            description={
                organization.organizationName
                || organization.organizationId
            }

            icon={
                <Trash2 className="size-5 text-destructive" />
            }

            busy={busy}

            width={500}

            height={360}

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

                        {busy ? "Deleting..." : "Delete Organization"}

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

                            Delete organization hierarchy?

                        </p>

                        <p className="text-xs text-muted-foreground">

                            This organization, its projects, services
                            and account mappings will be removed
                            from the local database.

                        </p>

                        <p className="text-xs text-muted-foreground">

                            This affects all registered accounts
                            associated with this organization.

                        </p>

                    </div>

                </div>


                <p className="text-xs text-muted-foreground">

                    Resources in Aiven Cloud will not be deleted.
                    They may be imported again during synchronization.

                </p>


                <div className="space-y-2">

                    <Label htmlFor="delete-organization-confirmation">

                        Type DELETE to confirm

                    </Label>


                    <Input

                        id="delete-organization-confirmation"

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