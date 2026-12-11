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
    useDeleteAivenProjectMutation,
} from "../services/aivenProjectApi";

import {
    getProjectErrorMessage,
} from "../utils/project.utils";

import type {
    AivenProject,
} from "../types/aivenProject.types";


interface DeleteProjectDialogProps {
    open: boolean;
    project: AivenProject;
    onClose: () => void;
    onDeleted?: () => void;
}


export function DeleteProjectDialog({
    open,
    project,
    onClose,
    onDeleted,
}: DeleteProjectDialogProps) {

    const inputId = useId();

    const submitting = useRef(false);

    const [confirmation, setConfirmation] = useState("");

    const [
        deleteProject,
        { isLoading: busy },
    ] = useDeleteAivenProjectMutation();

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

            await deleteProject(project.projectId).unwrap();

            toast.success("Project deleted successfully");

            setConfirmation("");

            if (onDeleted) {
                onDeleted();
            } else {
                onClose();
            }

        } catch (error) {

            toast.error(getProjectErrorMessage(error));

        } finally {

            submitting.current = false;
        }
    }


    return (
        <AppModal
            open={open}
            onClose={handleClose}
            title="Delete Project"
            description={project.projectId}
            icon={
                <Trash2 className="size-5 text-destructive" />
            }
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

                        {busy ? "Deleting..." : "Delete Project"}
                    </Button>

                </div>
            }
        >

            <div className="space-y-4">

                <div className="
                    flex items-start gap-3
                    rounded-md border border-red-500/20
                    bg-red-500/5 p-3
                ">

                    <TriangleAlert className="
                        mt-0.5 size-5 shrink-0
                        text-red-600 dark:text-red-400
                    " />

                    <div className="space-y-2">

                        <p className="text-sm font-semibold">
                            Delete project hierarchy?
                        </p>

                        <p className="text-xs text-muted-foreground">
                            This project and all its associated
                            services will be removed from the
                            local database.
                        </p>

                        <p className="text-xs text-muted-foreground">
                            The parent organization and registered
                            accounts will remain unchanged.
                        </p>

                    </div>

                </div>

                <p className="text-xs text-muted-foreground">
                    Resources in Aiven Cloud will not be deleted.
                    They may be imported again during synchronization.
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