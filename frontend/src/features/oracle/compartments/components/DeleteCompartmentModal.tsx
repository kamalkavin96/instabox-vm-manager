import { useEffect, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
    useDeleteOracleCompartmentMutation,
} from "../api/oracleCompartmentApi";

import type {
    OracleCompartment,
} from "../types/compartment.types";

import {
    getErrorMessage,
} from "../utils/compartment.utils";

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    compartment: OracleCompartment;
}

export default function DeleteCompartmentModal({
    open,
    onOpenChange,
    compartment,
}: Props) {

    const [confirmation, setConfirmation] = useState("");

    const [remove, { isLoading }] =
        useDeleteOracleCompartmentMutation();

    useEffect(() => {
        setConfirmation("");
    }, [open]);

    async function handleDelete() {

        if (confirmation !== compartment.name) return;

        try {

            const result = await remove({
                tenancyId: compartment.tenancyId,
                compartmentId: compartment.compartmentId,
            }).unwrap();

            toast.success("Deletion request accepted", {
                description:
                    result.workRequestId ??
                    "Synchronize to check the final status.",
            });

            onOpenChange(false);

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Deletion failed"),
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
                        Delete OCI Compartment
                    </DialogTitle>

                    <DialogDescription>
                        This requests deletion of the actual Oracle Cloud
                        compartment, not just the local database record.
                        Existing resources may prevent deletion.
                    </DialogDescription>

                </DialogHeader>

                <div className="space-y-2">

                    <p className="text-sm">
                        Type <strong>{compartment.name}</strong> to confirm.
                    </p>

                    <Input
                        value={confirmation}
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
                            compartment.rootCompartment ||
                            confirmation !== compartment.name
                        }
                        onClick={() => void handleDelete()}
                    >
                        {isLoading
                            ? <Loader2 className="size-4 animate-spin" />
                            : <Trash2 className="size-4" />}

                        Delete Compartment
                    </Button>

                </DialogFooter>

            </DialogContent>
        </Dialog>
    );
}