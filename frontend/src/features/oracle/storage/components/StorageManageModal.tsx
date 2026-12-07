import { useEffect, useRef, useState } from "react";

import { toast } from "sonner";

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
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    useUpdateOracleVolumeMutation,
    useCreateOracleVolumeBackupMutation,
    useDeleteOracleStorageMutation,
} from "../api/oracleStorageApi";

import type {
    OracleStorage,
} from "../types/storage.types";

import {
    getErrorMessage,
} from "../../tenancies/utils/tenancy.utils";

export type StorageManageAction =
    | "rename"
    | "resize"
    | "performance"
    | "backup"
    | "delete";

interface Props {
    resource: OracleStorage;
    action: StorageManageAction | null;
    onClose: () => void;
    onDeleted?: () => void;
}

export default function StorageManageModal({

    resource,

    action,

    onClose,

    onDeleted,

}: Props) {

    const [value, setValue] = useState("");

    const [backupType, setBackupType] =
        useState<"FULL" | "INCREMENTAL">("INCREMENTAL");

    const [confirmed, setConfirmed] = useState(false);

    const retryToken = useRef("");

    const [update, updateState] =
        useUpdateOracleVolumeMutation();

    const [backup, backupState] =
        useCreateOracleVolumeBackupMutation();

    const [remove, deleteState] =
        useDeleteOracleStorageMutation();

    const busy =
        updateState.isLoading ||
        backupState.isLoading ||
        deleteState.isLoading;

    useEffect(() => {

        if (!action) return;

        retryToken.current = crypto.randomUUID();

        setConfirmed(false);

        setValue(

            action === "rename"

                ? resource.displayName

                : action === "resize"

                    ? String(resource.sizeInGBs ?? "")

                    : action === "performance"

                        ? String(resource.vpusPerGB ?? 10)

                        : action === "backup"

                            ? `${resource.displayName}-backup`

                            : "",
        );

    }, [action, resource.resourceId]);

    const args = {

        tenancyId: resource.tenancyId,

        resourceId: resource.resourceId,
    };

    const isBootVolume =
        resource.resourceType === "BOOT_VOLUME";

    const vpuOptions = Array.from(

        { length: 13 },

        (_, index) => index * 10,

    ).filter(vpu => !isBootVolume || vpu !== 0);

    const valid =

        action === "delete"

            ? value === resource.displayName

            : action === "resize"

                ? Number.isInteger(Number(value)) &&
                  Number(value) > (resource.sizeInGBs ?? 0) &&
                  confirmed

                : action === "performance"

                    ? vpuOptions.includes(Number(value)) &&
                      confirmed

                    : !!value.trim() &&
                      (action !== "backup" || confirmed);

    async function submit() {

        if (!valid || busy) return;

        try {

            switch (action) {

                case "rename":

                    await update({

                        ...args,

                        body: {
                            displayName: value.trim(),
                        },

                    }).unwrap();

                    break;

                case "resize":

                    await update({

                        ...args,

                        body: {
                            sizeInGBs: Number(value),
                        },

                    }).unwrap();

                    break;

                case "performance":

                    await update({

                        ...args,

                        body: {
                            vpusPerGB: Number(value),
                        },

                    }).unwrap();

                    break;

                case "backup":

                    await backup({

                        ...args,

                        retryToken: retryToken.current,

                        body: {

                            displayName: value.trim(),

                            backupType,

                        },

                    }).unwrap();

                    break;

                case "delete":

                    await remove(args).unwrap();

                    onDeleted?.();

                    break;
            }

            toast.success("Operation submitted successfully");

            onClose();

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Storage operation failed"),
            );
        }
    }

    return (

        <Dialog

            open={action !== null}

            onOpenChange={open => {

                if (!open && !busy) onClose();

            }}

        >

            <DialogContent>

                <DialogHeader>

                    <DialogTitle className="capitalize">

                        {action} Storage Resource

                    </DialogTitle>

                    <DialogDescription>

                        {resource.displayName}

                    </DialogDescription>

                </DialogHeader>

                <div className="space-y-4">

                    {action === "performance" ? (

                        <div className="space-y-2">

                            <Label>Performance Level</Label>

                            <Select
                                value={value}
                                onValueChange={setValue}
                            >

                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>

                                <SelectContent>

                                    {vpuOptions.map(vpu => (

                                        <SelectItem

                                            key={vpu}

                                            value={String(vpu)}

                                        >

                                            {vpu} VPU/GB — {

                                                vpu === 0
                                                    ? "Lower Cost"
                                                    : vpu === 10
                                                        ? "Balanced"
                                                        : vpu === 20
                                                            ? "Higher Performance"
                                                            : "Ultra High Performance"

                                            }

                                        </SelectItem>

                                    ))}

                                </SelectContent>

                            </Select>

                        </div>

                    ) : (

                        <div className="space-y-2">

                            <Label>

                                {action === "resize"

                                    ? "New capacity in GB"

                                    : action === "delete"

                                        ? `Type ${resource.displayName} to confirm`

                                        : "Display Name"

                                }

                            </Label>

                            <Input

                                type={
                                    action === "resize"
                                        ? "number"
                                        : "text"
                                }

                                value={value}

                                onChange={event =>
                                    setValue(event.target.value)
                                }

                            />

                        </div>

                    )}

                    {action === "backup" && (

                        <Select

                            value={backupType}

                            onValueChange={value =>
                                setBackupType(
                                    value as "FULL" | "INCREMENTAL",
                                )
                            }

                        >

                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>

                            <SelectContent>

                                <SelectItem value="FULL">
                                    Full Backup
                                </SelectItem>

                                <SelectItem value="INCREMENTAL">
                                    Incremental Backup
                                </SelectItem>

                            </SelectContent>

                        </Select>

                    )}

                    {action === "delete" && (

                        <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">

                            This requests deletion of the actual OCI resource.
                            Data may be permanently lost. Verify attachments,
                            dependencies and backups before continuing.

                        </p>

                    )}

                    {["resize", "performance", "backup"].includes(
                        action ?? "",
                    ) && (

                        <label className="flex items-start gap-2 text-sm">

                            <input

                                type="checkbox"

                                checked={confirmed}

                                onChange={event =>
                                    setConfirmed(event.target.checked)
                                }

                            />

                            I understand this operation may incur additional
                            charges and affect storage availability.

                        </label>

                    )}

                </div>

                <DialogFooter>

                    <Button

                        variant="outline"

                        disabled={busy}

                        onClick={onClose}

                    >

                        Cancel

                    </Button>

                    <Button

                        variant={
                            action === "delete"
                                ? "destructive"
                                : "default"
                        }

                        disabled={!valid || busy}

                        onClick={() => void submit()}

                    >

                        {busy ? "Submitting..." : "Confirm"}

                    </Button>

                </DialogFooter>

            </DialogContent>

        </Dialog>
    );
}