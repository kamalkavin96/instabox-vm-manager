import { useId, useRef, useState } from "react";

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
    useDeleteAivenServiceMutation,
} from "../services/aivenServiceApi";

import {
    getServiceErrorMessage,
} from "../utils/service.utils";

import type {
    AivenService,
} from "../types/aivenService.types";


interface DeleteServiceDialogProps {

    open: boolean;
    service: AivenService;
    onClose: () => void;
    onDeleted?: () => void;
}


export function DeleteServiceDialog({
    open,
    service,
    onClose,
    onDeleted,
}: DeleteServiceDialogProps) {

    const inputId = useId();

    const submitting = useRef(false);

    const [confirmation, setConfirmation] = useState("");

    const [
        deleteService,
        { isLoading: busy },
    ] = useDeleteAivenServiceMutation();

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

            await deleteService({
                projectId: service.projectId,
                serviceName: service.serviceName,
            }).unwrap();

            toast.success("Service deleted successfully");

            setConfirmation("");

            if (onDeleted) {
                onDeleted();
            } else {
                onClose();
            }

        } catch (error) {

            toast.error(getServiceErrorMessage(error));

        } finally {

            submitting.current = false;
        }
    }


    return (
        <AppModal
            open={open}
            onClose={handleClose}
            title="Delete Service"
            description={service.serviceName}
            icon={<Trash2 className="size-5 text-destructive" />}
            busy={busy}
            width={500}
            height={350}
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

                        {busy ? "Deleting..." : "Delete Service"}
                    </Button>

                </div>
            }
        >

            <div className="space-y-4">

                <div className="
                    flex items-start gap-3 rounded-md
                    border border-red-500/20
                    bg-red-500/5 p-3
                ">

                    <TriangleAlert className="
                        mt-0.5 size-5 shrink-0
                        text-red-600 dark:text-red-400
                    " />

                    <div className="space-y-2">

                        <p className="text-sm font-semibold">
                            Remove service from local database?
                        </p>

                        <p className="text-xs text-muted-foreground">
                            Service information and its locally stored
                            connection configuration will be removed.
                        </p>

                        <p className="text-xs text-muted-foreground">
                            The parent project and organization
                            will remain unchanged.
                        </p>

                    </div>

                </div>

                <p className="text-xs text-muted-foreground">
                    The actual Aiven Cloud service will not be deleted.
                    Synchronization may import it again.
                </p>

                <div className="space-y-2">

                    <Label htmlFor={inputId}>
                        Type DELETE to confirm
                    </Label>

                    <Input
                        id={inputId}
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