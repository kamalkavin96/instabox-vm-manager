import { useEffect, useState } from "react";

import { AlertTriangle, Loader2 } from "lucide-react";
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
    useDeleteCloudflareZoneMutation,
} from "../api/cloudflareZoneApi";

import {
    getErrorMessage,
} from "../utils/zone.utils";

import type {
    CloudflareZone,
} from "../types/zone.types";

interface DeleteZoneModalProps {

    zone: CloudflareZone;

    open: boolean;

    onOpenChange: (open: boolean) => void;

    onDeleted?: () => void;
}

export function DeleteZoneModal({
    zone,
    open,
    onOpenChange,
    onDeleted,
}: DeleteZoneModalProps) {

    const [confirmation, setConfirmation] =
        useState("");

    const [
        deleteZone,
        { isLoading },
    ] = useDeleteCloudflareZoneMutation();

    useEffect(() => {

        if (open) setConfirmation("");

    }, [open]);

    const handleDelete = async () => {

        if (confirmation !== zone.name) return;

        try {

            await deleteZone({

                accountId: zone.accountId,

                zoneId: zone.zoneId,

            }).unwrap();

            toast.success("Zone deleted successfully");

            onOpenChange(false);

            onDeleted?.();

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to delete zone"
                )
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

                        <AlertTriangle className="size-5 text-destructive" />

                        Delete Cloudflare Zone

                    </DialogTitle>

                    <DialogDescription>

                        Permanently remove {zone.name} from Cloudflare.

                    </DialogDescription>

                </DialogHeader>

                <div className="space-y-4">

                    <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-4">

                        <p className="font-medium">
                            {zone.name}
                        </p>

                        <p className="mt-1 break-all text-xs text-muted-foreground">
                            {zone.zoneId}
                        </p>

                        <p className="mt-3 text-sm text-destructive">

                            Deleting this zone may disrupt DNS resolution,
                            websites, email delivery and tunnel hostnames.
                            Back up DNS records before proceeding.

                        </p>

                    </div>

                    <p className="text-sm">

                        Type <strong>{zone.name}</strong> to confirm.

                    </p>

                    <Input
                        value={confirmation}
                        placeholder={zone.name}
                        disabled={isLoading}
                        onChange={(event) =>
                            setConfirmation(event.target.value)
                        }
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
                            confirmation !== zone.name
                        }
                        onClick={handleDelete}
                    >

                        {isLoading && (
                            <Loader2 className="size-4 animate-spin" />
                        )}

                        Delete Zone

                    </Button>

                </DialogFooter>

            </DialogContent>

        </Dialog>
    );
}