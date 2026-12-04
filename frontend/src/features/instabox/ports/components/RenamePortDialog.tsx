import { useEffect } from "react";

import {
    Network,
    Loader2,
    Save,
    ShieldAlert,
} from "lucide-react";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

import {
    renamePortSchema,
    type RenamePortFormValues,
} from "../schemas/port.schema";

import { useRenameMachinePortMutation } from "../services/portApi";

import type { MachinePort } from "../types/port.types";
import { getPortError } from "../utils/port.utils";

interface Props {
    port: MachinePort | null;
    onClose: () => void;
}

export default function RenamePortDialog({
    port,
    onClose,
}: Readonly<Props>) {
    const [
        renamePort,
        {
            isLoading,
            error,
            reset: resetMutation,
        },
    ] = useRenameMachinePortMutation();

    const {
        register,
        control,
        reset,
        handleSubmit,
        formState: { errors },
    } = useForm<RenamePortFormValues>({
        resolver: zodResolver(renamePortSchema),
        defaultValues: {
            name: "",
            rotateToken: false,
        },
    });

    useEffect(() => {
        reset({
            name: port?.portName ?? "",
            rotateToken: false,
        });

        resetMutation();
    }, [port, reset, resetMutation]);

    function closeDialog() {
        if (isLoading) return;

        resetMutation();
        onClose();
    }

    async function onSubmit(values: RenamePortFormValues) {
        if (!port?.machineId || port.portNumber == null) {
            toast.error("Machine ID or port number is missing.");
            return;
        }

        try {
            await renamePort({
                machineId: port.machineId,
                portNumber: port.portNumber,
                name: values.name,
                rotateToken: values.rotateToken,
            }).unwrap();

            toast.success(
                `Port ${port.portNumber} updated successfully.`
            );

            resetMutation();
            onClose();

        } catch (error) {
            toast.error(
                getPortError(error, "Failed to update port.")
            );
        }
    }

    return (
        <Dialog
            open={Boolean(port)}
            onOpenChange={(open) => {
                if (!open) closeDialog();
            }}
        >
            <DialogContent
                className="sm:max-w-md"
                showCloseButton={!isLoading}
                onEscapeKeyDown={(event) => {
                    if (isLoading) event.preventDefault();
                }}
                onInteractOutside={(event) => {
                    if (isLoading) event.preventDefault();
                }}
            >
                <DialogHeader>
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                            <Network className="size-5" />
                        </div>

                        <div>
                            <DialogTitle>
                                Rename Port
                            </DialogTitle>

                            <DialogDescription className="mt-1 text-xs">
                                Update port name and access token.
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                <form
                    onSubmit={handleSubmit(onSubmit)}
                    className="space-y-4"
                >
                    {error && (
                        <div
                            role="alert"
                            className="rounded-md border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive"
                        >
                            {getPortError(error, "Failed to update port.")}
                        </div>
                    )}

                    {/* Machine information */}
                    <div className="rounded-md border bg-muted/30 p-3">
                        <p className="text-[11px] text-muted-foreground">
                            Target Machine
                        </p>

                        <p className="mt-1 text-sm font-semibold">
                            {port?.machineName || "Machine"}
                        </p>

                        <p className="mt-1 break-all font-mono text-[10px] text-muted-foreground">
                            {port?.machineId}
                        </p>
                    </div>

                    {/* Read-only port number */}
                    <div className="space-y-2">
                        <Label htmlFor="port-number">
                            Port Number
                        </Label>

                        <Input
                            id="port-number"
                            value={port?.portNumber ?? ""}
                            readOnly
                            disabled
                            className="font-mono"
                        />
                    </div>

                    {/* Port name */}
                    <div className="space-y-2">
                        <Label htmlFor="port-name">
                            Port Name
                        </Label>

                        <Input
                            id="port-name"
                            placeholder="Enter port name"
                            disabled={isLoading}
                            aria-invalid={Boolean(errors.name)}
                            {...register("name")}
                        />

                        {errors.name && (
                            <p className="text-xs text-destructive">
                                {errors.name.message}
                            </p>
                        )}
                    </div>

                    {/* Token rotation */}
                    <Controller
                        name="rotateToken"
                        control={control}
                        render={({ field }) => (
                            <div className="rounded-md border border-border p-3">
                                <div className="flex items-center justify-between gap-3">
                                    <Label htmlFor="rotate-token">
                                        Rotate Access Token
                                    </Label>

                                    <Switch
                                        id="rotate-token"
                                        checked={field.value}
                                        onCheckedChange={field.onChange}
                                        disabled={isLoading}
                                    />
                                </div>

                                <p className="mt-2 text-xs text-muted-foreground">
                                    Generate a new access token for this port.
                                </p>

                                {field.value && (
                                    <div className="mt-3 flex items-start gap-2 rounded-sm bg-amber-50 p-2 text-xs text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                                        <ShieldAlert className="size-4 shrink-0" />

                                        Existing access URLs may become invalid.
                                    </div>
                                )}
                            </div>
                        )}
                    />

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={isLoading}
                            onClick={closeDialog}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="submit"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : (
                                <Save className="size-4" />
                            )}

                            {isLoading ? "Saving..." : "Save Changes"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}