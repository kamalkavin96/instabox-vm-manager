import { useEffect, useState } from "react";

import { Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

import { useRevokeTailscaleAuthKeyMutation }
    from "../api/tailscaleAuthKeyApi";

import type { TailscaleAuthKey }
    from "../types/authKey.types";

interface Props {
    authKey: TailscaleAuthKey | null;
    onClose: () => void;
}

export default function RevokeAuthKeyModal({
    authKey,
    onClose,
}: Props) {

    const [confirmation, setConfirmation] =
        useState("");

    const [revoke, { isLoading }] =
        useRevokeTailscaleAuthKeyMutation();

    useEffect(() => {

        setConfirmation("");

    }, [authKey]);

    const submit = async () => {

        if (!authKey || confirmation !== "REVOKE") {
            return;
        }

        try {

            await revoke({
                accountId: authKey.accountId,
                keyId: authKey.keyId,
            }).unwrap();

            toast.success("Auth key revoked");

            onClose();

        } catch {

            toast.error(
                "Unable to revoke auth key. Refresh its status before retrying."
            );
        }
    };

    return (
        <Dialog
            open={Boolean(authKey)}
            onOpenChange={open => {
                if (!open && !isLoading) onClose();
            }}
        >
            <DialogContent>

                <DialogHeader>

                    <DialogTitle>
                        Revoke Auth Key
                    </DialogTitle>

                    <DialogDescription>
                        {authKey?.description ?? authKey?.keyId}
                    </DialogDescription>

                </DialogHeader>

                <div className="space-y-4">

                    <p className="text-sm text-muted-foreground">
                        This key will no longer be usable for registering
                        devices. Existing registered devices will not
                        automatically disconnect.
                    </p>

                    <p className="text-sm font-medium">
                        Type REVOKE to confirm.
                    </p>

                    <Input
                        value={confirmation}
                        disabled={isLoading}
                        onChange={event =>
                            setConfirmation(event.target.value)
                        }
                    />

                </div>

                <DialogFooter>

                    <Button
                        variant="outline"
                        disabled={isLoading}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        variant="destructive"
                        disabled={
                            confirmation !== "REVOKE" ||
                            isLoading
                        }
                        onClick={submit}
                    >
                        {isLoading
                            ? <Loader2 className="size-4 animate-spin" />
                            : <Trash2 className="size-4" />}

                        Revoke Key
                    </Button>

                </DialogFooter>

            </DialogContent>
        </Dialog>
    );
}