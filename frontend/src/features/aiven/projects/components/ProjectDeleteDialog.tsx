import {
    useId,
    useRef,
    useState,
    type FormEvent,
} from "react";

import {
    Trash2,
    Loader2,
    AlertTriangle,
} from "lucide-react";

import { toast } from "sonner";

import AppModal from "@/components/common/AppModal";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    getAivenErrorMessage,
} from "../../utils/aivenError.utils";

import {
    useDeleteAivenProjectMutation,
} from "../services/aivenProjectApi";

import type {
    AivenProject,
} from "../types/aivenProject.types";


interface ProjectDeleteDialogProps {
    open: boolean;
    credentialId: number;
    project: AivenProject;
    onClose: () => void;
    onDeleted?: () => void;
}


export function ProjectDeleteDialog(
    props: ProjectDeleteDialogProps,
) {

    if (!props.open) return null;

    return (
        <ProjectDeleteDialogContent
            key={`${props.credentialId}:${props.project.organizationId}:${props.project.projectId}`}
            {...props}
        />
    );
}


function ProjectDeleteDialogContent({
    open,
    credentialId,
    project,
    onClose,
    onDeleted,
}: ProjectDeleteDialogProps) {

    const formId = useId();

    const submitting = useRef(false);

    const [confirmation, setConfirmation] =
        useState("");

    const [
        deleteProject,
        { isLoading },
    ] = useDeleteAivenProjectMutation();

    const confirmed =
        confirmation === project.projectId;


    async function handleDelete(
        event: FormEvent<HTMLFormElement>,
    ) {

        event.preventDefault();

        if (
            !confirmed ||
            submitting.current
        ) return;

        submitting.current = true;

        try {

            await deleteProject({
                credentialId,
                organizationId: project.organizationId,
                projectId: project.projectId,
                confirmation,
            }).unwrap();

            toast.success("Project deleted");

            onClose();

            onDeleted?.();

        } catch (error) {

            toast.error(
                getAivenErrorMessage(error),
            );

        } finally {

            submitting.current = false;

        }

    }


    return (
        <AppModal
            open={open}
            onClose={onClose}
            title="Delete Project"
            icon={<Trash2 className="size-5 text-destructive" />}
            busy={isLoading}
            width={520}
            height={420}
            footer={
                <div className="flex justify-end gap-2">

                    <Button
                        type="button"
                        variant="outline"
                        disabled={isLoading}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        type="submit"
                        form={formId}
                        variant="destructive"
                        disabled={!confirmed || isLoading}
                    >
                        {isLoading && (
                            <Loader2 className="size-4 animate-spin" />
                        )}

                        Delete Project

                    </Button>

                </div>
            }
        >

            <form
                id={formId}
                onSubmit={handleDelete}
                className="space-y-5"
            >

                <div className="flex gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-4">

                    <AlertTriangle className="size-5 shrink-0 text-destructive" />

                    <div className="space-y-1">

                        <p className="font-semibold text-destructive">
                            Permanent deletion
                        </p>

                        <p className="text-sm">
                            Deleting this project may affect associated
                            services and data. Verify backups and
                            dependencies before continuing.
                        </p>

                    </div>

                </div>


                <div className="space-y-2">

                    <p className="text-sm">
                        Organization:
                        {" "}
                        <strong>{project.organizationId}</strong>
                    </p>

                    <p className="text-sm">
                        Type
                        {" "}
                        <strong>{project.projectId}</strong>
                        {" "}
                        to confirm deletion.
                    </p>

                    <Label htmlFor={`${formId}-confirmation`}>
                        Confirmation
                    </Label>

                    <Input
                        id={`${formId}-confirmation`}
                        value={confirmation}
                        disabled={isLoading}
                        autoComplete="off"
                        onChange={(event) =>
                            setConfirmation(event.target.value)
                        }
                    />

                </div>

            </form>

        </AppModal>
    );
}