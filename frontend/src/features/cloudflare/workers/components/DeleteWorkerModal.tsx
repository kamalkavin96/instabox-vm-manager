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
    useDeleteCloudflareWorkerMutation,
} from "../api/cloudflareWorkerApi";

import type {
    CloudflareWorker,
} from "../types/worker.types";

import {
    getWorkerIdentifier,
    getErrorMessage,
} from "../utils/worker.utils";

interface DeleteWorkerModalProps {
    worker: CloudflareWorker;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onDeleted?: () => void;
}

export function DeleteWorkerModal({
    worker,
    open,
    onOpenChange,
    onDeleted,
}: DeleteWorkerModalProps) {

    const [confirmation, setConfirmation] = useState("");

    const [deleteWorker, { isLoading }] =
        useDeleteCloudflareWorkerMutation();

    const confirmed = confirmation === worker.name;

    const close = () => {
        setConfirmation("");
        onOpenChange(false);
    };

    const handleDelete = async () => {

        if (!confirmed || isLoading) return;

        try {
            await deleteWorker(
                getWorkerIdentifier(worker)
            ).unwrap();

            toast.success("Worker deleted successfully");

            close();
            onDeleted?.();

        } catch (error) {
            toast.error(
                getErrorMessage(error, "Failed to delete Worker")
            );
        }
    };

    return (
        <AlertDialog
            open={open}
            onOpenChange={(value) => {
                if (!value && !isLoading) close();
            }}
        >
            <AlertDialogContent>

                <AlertDialogHeader>

                    <AlertDialogTitle className="flex items-center gap-2">
                        <AlertTriangle className="size-5 text-destructive" />
                        Delete Worker
                    </AlertDialogTitle>

                    <AlertDialogDescription>
                        Permanently delete {worker.name}?
                    </AlertDialogDescription>

                </AlertDialogHeader>

                <div className="space-y-4">

                    <div className="rounded-lg border border-destructive/30
                                    bg-destructive/5 p-4 text-sm">

                        This deletes the actual Cloudflare Worker,
                        not just its local database record.
                        Existing deployments and dependent
                        applications may be affected.

                    </div>

                    <div className="space-y-2">

                        <Label htmlFor="delete-worker-confirmation">
                            Type "{worker.name}" to confirm
                        </Label>

                        <Input
                            id="delete-worker-confirmation"
                            value={confirmation}
                            disabled={isLoading}
                            autoComplete="off"
                            onChange={(event) =>
                                setConfirmation(event.target.value)
                            }
                        />

                    </div>

                </div>

                <AlertDialogFooter>

                    <Button
                        variant="outline"
                        disabled={isLoading}
                        onClick={close}
                    >
                        Cancel
                    </Button>

                    <Button
                        variant="destructive"
                        disabled={!confirmed || isLoading}
                        onClick={handleDelete}
                    >
                        {isLoading
                            ? <Loader2 className="size-4 animate-spin" />
                            : <Trash2 className="size-4" />
                        }

                        Delete Worker
                    </Button>

                </AlertDialogFooter>

            </AlertDialogContent>
        </AlertDialog>
    );
}