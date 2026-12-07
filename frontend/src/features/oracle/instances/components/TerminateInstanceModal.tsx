import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

import {
    useTerminateOracleInstanceMutation,
} from "../api/oracleInstanceApi";

import type {
    OracleInstance,
} from "../types/instance.types";

import {
    getErrorMessage,
} from "../../tenancies/utils/tenancy.utils";

export default function TerminateInstanceModal({
    instance,
    open,
    onOpenChange,
}: {
    instance: OracleInstance;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {

    const [confirmation, setConfirmation] = useState("");

    const [preserveBootVolume, setPreserveBootVolume] =
        useState(true);

    const [terminate, { isLoading }] =
        useTerminateOracleInstanceMutation();

    useEffect(() => {

        setConfirmation("");
        setPreserveBootVolume(true);

    }, [open]);

    async function handleTerminate() {

        if (confirmation !== instance.displayName) return;

        try {

            await terminate({
                tenancyId: instance.tenancyId,
                instanceId: instance.instanceId,
                preserveBootVolume,
            }).unwrap();

            toast.success("Termination request accepted");

            onOpenChange(false);

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Termination failed"),
            );
        }
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                if (!isLoading) onOpenChange(value);
            }}
        >

            <DialogContent>

                <DialogHeader>

                    <DialogTitle className="text-destructive">
                        Terminate Instance
                    </DialogTitle>

                    <DialogDescription>
                        This permanently terminates the actual OCI virtual
                        machine. This operation cannot be undone.
                    </DialogDescription>

                </DialogHeader>

                <div className="space-y-4">

                    <div className="flex items-center justify-between rounded-lg border p-4">

                        <div>

                            <p className="text-sm font-medium">
                                Preserve Boot Volume
                            </p>

                            <p className="text-xs text-muted-foreground">
                                Retained storage may continue to incur charges.
                            </p>

                        </div>

                        <Switch
                            checked={preserveBootVolume}
                            disabled={isLoading}
                            onCheckedChange={setPreserveBootVolume}
                        />

                    </div>

                    <p className="text-sm">
                        Type <strong>{instance.displayName}</strong> to confirm.
                    </p>

                    <Input
                        value={confirmation}
                        disabled={isLoading}
                        onChange={(e) =>
                            setConfirmation(e.target.value)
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
                            confirmation !== instance.displayName
                        }
                        onClick={() => void handleTerminate()}
                    >
                        {isLoading
                            ? "Terminating..."
                            : "Terminate Instance"}
                    </Button>

                </DialogFooter>

            </DialogContent>

        </Dialog>
    );
}