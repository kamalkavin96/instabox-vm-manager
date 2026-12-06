import { useEffect, useState } from "react";

import {
    Loader2,
    AlertTriangle,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import {
    useDeleteCloudflareTunnelMutation,
} from "../api/cloudflareTunnelApi";

import type {
    CloudflareTunnel,
} from "../types/tunnel.types";

import {
    getErrorMessage,
} from "../utils/tunnel.utils";

interface DeleteTunnelModalProps {
    tunnel: CloudflareTunnel;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onDeleted?: () => void;
}

export function DeleteTunnelModal({
    tunnel,
    open,
    onOpenChange,
    onDeleted,
}: DeleteTunnelModalProps) {

    const [confirmation, setConfirmation] =
        useState("");

    const [
        deleteTunnel,
        { isLoading },
    ] = useDeleteCloudflareTunnelMutation();

    useEffect(() => {

        if (open) {
            setConfirmation("");
        }

    }, [open]);

    const handleDelete = async () => {

        if (confirmation !== tunnel.name) {
            return;
        }

        try {

            await deleteTunnel({

                accountId: tunnel.accountId,
                tunnelId: tunnel.tunnelId,

            }).unwrap();

            toast.success("Tunnel deleted successfully");

            onOpenChange(false);

            onDeleted?.();

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to delete tunnel"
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

                    <DialogTitle className="flex items-center gap-2">

                        <AlertTriangle className="size-5 text-destructive" />

                        Delete Tunnel

                    </DialogTitle>

                    <DialogDescription>
                        Permanently delete this tunnel from Cloudflare.
                    </DialogDescription>

                </DialogHeader>

                <div className="space-y-4">

                    <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-4">

                        <p className="font-medium">
                            {tunnel.name}
                        </p>

                        <p className="mt-1 break-all text-xs text-muted-foreground">
                            {tunnel.tunnelId}
                        </p>

                        <p className="mt-3 text-sm text-destructive">
                            Applications using this tunnel may become
                            inaccessible. Existing DNS records and
                            installed connectors may require cleanup.
                        </p>

                    </div>

                    <p className="text-sm">
                        Type <strong>{tunnel.name}</strong> to confirm.
                    </p>

                    <Input
                        value={confirmation}
                        onChange={(event) =>
                            setConfirmation(event.target.value)
                        }
                        disabled={isLoading}
                        placeholder={tunnel.name}
                    />

                </div>

                <DialogFooter>

                    <Button
                        variant="outline"
                        disabled={isLoading}
                        onClick={() => onOpenChange(false)}
                    >
                        Cancel
                    </Button>

                    <Button
                        variant="destructive"
                        disabled={
                            isLoading ||
                            confirmation !== tunnel.name
                        }
                        onClick={handleDelete}
                    >

                        {isLoading && (
                            <Loader2 className="size-4 animate-spin" />
                        )}

                        Delete Tunnel

                    </Button>

                </DialogFooter>

            </DialogContent>

        </Dialog>
    );
}