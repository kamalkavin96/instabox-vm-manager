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
import { Label } from "@/components/ui/label";

import {
    useDeleteOracleTenancyMutation,
} from "../api/oracleTenancyApi";

import type {
    OracleTenancy,
} from "../types/tenancy.types";

import {
    getErrorMessage,
} from "../utils/tenancy.utils";

interface DeleteTenancyModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    tenancy: OracleTenancy;
    onDeleted?: () => void;
}

export default function DeleteTenancyModal({
    open,
    onOpenChange,
    tenancy,
    onDeleted,
}: DeleteTenancyModalProps) {

    const [confirmation, setConfirmation] = useState("");

    const [deleteTenancy, { isLoading }] =
        useDeleteOracleTenancyMutation();

    useEffect(() => {
        setConfirmation("");
    }, [open, tenancy.tenancyId]);

    async function handleDelete() {

        if (confirmation !== "DELETE") return;

        try {

            await deleteTenancy(
                tenancy.tenancyId,
            ).unwrap();

            toast.success("Oracle tenancy removed");

            onOpenChange(false);
            onDeleted?.();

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

                    <DialogTitle className="flex items-center gap-2 text-destructive">
                        <Trash2 className="size-5" />
                        Remove Oracle Tenancy
                    </DialogTitle>

                    <DialogDescription>
                        Remove {tenancy.accountName} from Cloud Manager.
                        This does not delete your actual Oracle Cloud
                        account or remote resources.
                    </DialogDescription>

                </DialogHeader>

                <div className="space-y-2">

                    <Label htmlFor="delete-confirmation">
                        Type DELETE to confirm
                    </Label>

                    <Input
                        id="delete-confirmation"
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
                            confirmation !== "DELETE"
                        }
                        onClick={() => void handleDelete()}
                    >
                        {isLoading && (
                            <Loader2 className="size-4 animate-spin" />
                        )}

                        Remove Tenancy
                    </Button>

                </DialogFooter>

            </DialogContent>
        </Dialog>
    );
}