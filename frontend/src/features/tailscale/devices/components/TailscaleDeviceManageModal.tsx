import { useEffect, useState } from "react";

import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

import {
    useRenameTailscaleDeviceMutation,
    useUpdateTailscaleDeviceTagsMutation,
    useUpdateTailscaleDeviceAuthorizationMutation,
    useUpdateTailscaleDeviceKeyExpiryMutation,
    useExpireTailscaleDeviceKeyMutation,
    useDeleteTailscaleDeviceMutation,
} from "../api/tailscaleDeviceApi";

import type {
    TailscaleDevice,
    DeviceManageAction,
} from "../types/tailscaleDevice.types";

interface Props {
    device: TailscaleDevice;
    action: DeviceManageAction | null;
    onClose: () => void;
    onDeleted?: () => void;
}

export default function TailscaleDeviceManageModal({
    device,
    action,
    onClose,
    onDeleted,
}: Props) {

    const [value, setValue] = useState("");
    const [loading, setLoading] = useState(false);

    const [rename] = useRenameTailscaleDeviceMutation();
    const [updateTags] = useUpdateTailscaleDeviceTagsMutation();
    const [authorize] = useUpdateTailscaleDeviceAuthorizationMutation();
    const [updateKey] = useUpdateTailscaleDeviceKeyExpiryMutation();
    const [expire] = useExpireTailscaleDeviceKeyMutation();
    const [remove] = useDeleteTailscaleDeviceMutation();

    useEffect(() => {

        if (action === "rename") {
            setValue(device.hostname ?? "");
        } else if (action === "tags") {
            setValue(device.tags?.join(", ") ?? "");
        } else {
            setValue("");
        }

    }, [action, device]);

    if (!action) return null;

    const args = {
        accountId: device.accountId,
        deviceId: device.deviceId,
    };

    const deviceName =
        device.hostname ??
        device.name ??
        device.deviceId;

    const titles: Record<DeviceManageAction, string> = {
        rename: "Rename Device",
        tags: "Manage Device Tags",
        authorization: device.authorized
            ? "Deauthorize Device"
            : "Authorize Device",
        "key-expiry": device.keyExpiryDisabled
            ? "Enable Key Expiry"
            : "Disable Key Expiry",
        expire: "Expire Device Key",
        delete: "Remove Device",
    };

    const destructive =
        action === "delete" ||
        action === "expire" ||
        (action === "authorization" && device.authorized === true);

    const requiresConfirmation =
        destructive ||
        action === "tags" ||
        action === "key-expiry";

    const tags = value
        .split(",")
        .map(tag => tag.trim())
        .filter(Boolean);

    const valid =
        action === "rename"
            ? /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/.test(value)
            : action === "tags"
                ? tags.length > 0 &&
                  tags.every(tag => /^tag:[a-zA-Z0-9-]+$/.test(tag))
                : requiresConfirmation
                    ? value === deviceName
                    : true;

    const submit = async () => {

        if (!valid) return;

        setLoading(true);

        try {

            switch (action) {

                case "rename":

                    await rename({
                        ...args,
                        name: value,
                    }).unwrap();

                    break;

                case "tags":

                    await updateTags({
                        ...args,
                        tags,
                    }).unwrap();

                    break;

                case "authorization":

                    await authorize({
                        ...args,
                        authorized: !device.authorized,
                    }).unwrap();

                    break;

                case "key-expiry":

                    await updateKey({
                        ...args,
                        keyExpiryDisabled: !device.keyExpiryDisabled,
                    }).unwrap();

                    break;

                case "expire":

                    await expire(args).unwrap();

                    break;

                case "delete":

                    await remove(args).unwrap();

                    onDeleted?.();

                    break;
            }

            toast.success("Device operation completed");

            onClose();

        } catch {

            toast.error(
                "Operation failed. Check permissions and refresh device state."
            );

        } finally {

            setLoading(false);
        }
    };

    return (
        <Dialog
            open={Boolean(action)}
            onOpenChange={open => {
                if (!open && !loading) onClose();
            }}
        >
            <DialogContent>

                <DialogHeader>
                    <DialogTitle>
                        {titles[action]}
                    </DialogTitle>

                    <DialogDescription>
                        Manage {deviceName}
                    </DialogDescription>
                </DialogHeader>

                {action === "rename" ? (

                    <div className="space-y-2">
                        <Label>Device Name</Label>

                        <Input
                            value={value}
                            disabled={loading}
                            onChange={event =>
                                setValue(event.target.value)
                            }
                        />
                    </div>

                ) : action === "tags" ? (

                    <div className="space-y-3">

                        <Label>Tags — comma separated</Label>

                        <Input
                            value={value}
                            disabled={loading}
                            placeholder="tag:server, tag:database"
                            onChange={event =>
                                setValue(event.target.value)
                            }
                        />

                        <p className="text-sm text-amber-600">
                            Changing tags may replace the device's
                            user identity and access permissions.
                        </p>

                    </div>

                ) : (

                    <div className="space-y-3">

                        <p className="text-sm text-muted-foreground">

                            {destructive
                                ? "This operation may interrupt device connectivity and require reauthentication."
                                : "This will update the device configuration in Tailscale."}

                        </p>

                        {requiresConfirmation && (
                            <>
                                <Label>
                                    Type {deviceName} to confirm
                                </Label>

                                <Input
                                    value={value}
                                    disabled={loading}
                                    onChange={event =>
                                        setValue(event.target.value)
                                    }
                                />
                            </>
                        )}

                    </div>

                )}

                <DialogFooter>

                    <Button
                        variant="outline"
                        disabled={loading}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        variant={destructive ? "destructive" : "default"}
                        disabled={!valid || loading}
                        onClick={submit}
                    >
                        {loading && (
                            <Loader2 className="size-4 animate-spin" />
                        )}

                        Confirm

                    </Button>

                </DialogFooter>

            </DialogContent>
        </Dialog>
    );
}