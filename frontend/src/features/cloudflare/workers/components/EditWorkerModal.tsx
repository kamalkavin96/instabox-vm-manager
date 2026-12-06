import { useEffect } from "react";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Loader2, Pencil } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import {
    useUpdateCloudflareWorkerMutation,
} from "../api/cloudflareWorkerApi";

import {
    updateWorkerSchema,
    type UpdateWorkerForm,
} from "../schemas/worker.schema";

import type {
    CloudflareWorker,
    UpdateWorkerRequest,
} from "../types/worker.types";

import {
    getWorkerIdentifier,
    parseTags,
    getErrorMessage,
} from "../utils/worker.utils";

interface EditWorkerModalProps {
    worker: CloudflareWorker;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function EditWorkerModal({
    worker,
    open,
    onOpenChange,
}: EditWorkerModalProps) {

    const [updateWorker, { isLoading }] =
        useUpdateCloudflareWorkerMutation();

    const form = useForm<UpdateWorkerForm>({
        resolver: zodResolver(updateWorkerSchema),

        defaultValues: {
            name: worker.name,
            logpush: worker.logpush ?? false,
            observabilityEnabled:
                worker.observabilityEnabled ?? false,
            tags: worker.tags?.join(", ") ?? "",
        },
    });

    const { reset } = form;

    useEffect(() => {
        if (open) {
            reset({
                name: worker.name,
                logpush: worker.logpush ?? false,
                observabilityEnabled:
                    worker.observabilityEnabled ?? false,
                tags: worker.tags?.join(", ") ?? "",
            });
        }
    }, [open, worker, reset]);

    const onSubmit = async (values: UpdateWorkerForm) => {

        const body: UpdateWorkerRequest = {};

        const dirty = form.formState.dirtyFields;

        if (dirty.name) {
            body.name = values.name;
        }

        if (dirty.logpush) {
            body.logpush = values.logpush;
        }

        if (dirty.tags) {
            body.tags = parseTags(values.tags);
        }

        if (dirty.observabilityEnabled) {
            body.observability = {
                ...worker.observability,
                enabled: values.observabilityEnabled,
            };
        }

        if (Object.keys(body).length === 0) {
            onOpenChange(false);
            return;
        }

        try {
            await updateWorker({
                ...getWorkerIdentifier(worker),
                body,
            }).unwrap();

            toast.success("Worker updated successfully");
            onOpenChange(false);

        } catch (error) {
            toast.error(
                getErrorMessage(error, "Failed to update Worker")
            );
        }
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                if (!isLoading) onOpenChange(value);
            }}
        >
            <DialogContent>

                <DialogHeader>

                    <DialogTitle className="flex items-center gap-2">
                        <Pencil className="size-5" />
                        Edit Worker
                    </DialogTitle>

                    <DialogDescription>
                        Update Worker metadata and configuration.
                    </DialogDescription>

                </DialogHeader>

                <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="space-y-4"
                >

                    <div className="space-y-2">
                        <Label>Worker ID</Label>
                        <Input value={worker.workerId} disabled />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="edit-worker-name">
                            Worker Name
                        </Label>

                        <Input
                            id="edit-worker-name"
                            disabled={isLoading}
                            {...form.register("name")}
                        />

                        <p className="text-xs text-destructive">
                            {form.formState.errors.name?.message}
                        </p>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="edit-worker-tags">Tags</Label>

                        <Input
                            id="edit-worker-tags"
                            disabled={isLoading}
                            {...form.register("tags")}
                        />
                    </div>

                    <div className="flex items-center justify-between rounded-lg border p-3">

                        <Label>Observability</Label>

                        <Controller
                            name="observabilityEnabled"
                            control={form.control}
                            render={({ field }) => (
                                <Switch
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                    disabled={isLoading}
                                    aria-label="Observability"
                                />
                            )}
                        />

                    </div>

                    <div className="flex items-center justify-between rounded-lg border p-3">

                        <Label>Logpush</Label>

                        <Controller
                            name="logpush"
                            control={form.control}
                            render={({ field }) => (
                                <Switch
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                    disabled={isLoading}
                                    aria-label="Logpush"
                                />
                            )}
                        />

                    </div>

                    <DialogFooter>

                        <Button
                            type="button"
                            variant="outline"
                            disabled={isLoading}
                            onClick={() => onOpenChange(false)}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="submit"
                            disabled={
                                isLoading || !form.formState.isDirty
                            }
                        >
                            {isLoading && (
                                <Loader2 className="size-4 animate-spin" />
                            )}

                            Save Changes
                        </Button>

                    </DialogFooter>

                </form>

            </DialogContent>
        </Dialog>
    );
}