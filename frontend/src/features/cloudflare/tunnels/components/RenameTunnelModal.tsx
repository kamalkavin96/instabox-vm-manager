import { useEffect } from "react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import {
    useUpdateCloudflareTunnelMutation,
} from "../api/cloudflareTunnelApi";

import {
    tunnelNameSchema,
    type TunnelNameFormValues,
} from "../schemas/tunnel.schema";

import type {
    CloudflareTunnel,
} from "../types/tunnel.types";

import {
    getErrorMessage,
} from "../utils/tunnel.utils";

interface RenameTunnelModalProps {
    tunnel: CloudflareTunnel;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function RenameTunnelModal({
    tunnel,
    open,
    onOpenChange,
}: RenameTunnelModalProps) {

    const [
        updateTunnel,
        { isLoading },
    ] = useUpdateCloudflareTunnelMutation();

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isDirty },
    } = useForm<TunnelNameFormValues>({

        resolver: zodResolver(tunnelNameSchema),

        defaultValues: {
            name: tunnel.name,
        },

    });

    useEffect(() => {

        if (open) {
            reset({
                name: tunnel.name,
            });
        }

    }, [open, tunnel.name, reset]);

    const onSubmit = async (
        values: TunnelNameFormValues
    ) => {

        try {

            await updateTunnel({

                accountId: tunnel.accountId,
                tunnelId: tunnel.tunnelId,

                body: {
                    name: values.name,
                },

            }).unwrap();

            toast.success("Tunnel renamed successfully");

            onOpenChange(false);

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to rename tunnel"
                )
            );
        }
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                if (!isLoading) {
                    onOpenChange(value);
                }
            }}
        >

            <DialogContent>

                <DialogHeader>

                    <DialogTitle>
                        Rename Tunnel
                    </DialogTitle>

                    <DialogDescription>
                        Update the name of {tunnel.name}.
                    </DialogDescription>

                </DialogHeader>

                <form
                    onSubmit={handleSubmit(onSubmit)}
                    className="space-y-4"
                >

                    <div className="space-y-2">

                        <Label htmlFor="rename-tunnel">
                            Tunnel Name
                        </Label>

                        <Input
                            id="rename-tunnel"
                            disabled={isLoading}
                            {...register("name")}
                        />

                        {errors.name && (

                            <p className="text-sm text-destructive">
                                {errors.name.message}
                            </p>

                        )}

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
                            disabled={isLoading || !isDirty}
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