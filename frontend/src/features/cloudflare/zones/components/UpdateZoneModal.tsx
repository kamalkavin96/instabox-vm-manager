import { useEffect, useState } from "react";

import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    useUpdateCloudflareZoneMutation,
} from "../api/cloudflareZoneApi";

import {
    ZONE_TYPE_OPTIONS,
    getErrorMessage,
} from "../utils/zone.utils";

import {
    vanityNameServersSchema,
} from "../schemas/zone.schema";

import type {
    CloudflareZone,
    ZoneType,
    UpdateZoneRequest,
} from "../types/zone.types";

type UpdateMode =
    | "paused"
    | "type"
    | "nameservers";

interface UpdateZoneModalProps {

    zone: CloudflareZone;

    open: boolean;

    onOpenChange: (open: boolean) => void;
}

export function UpdateZoneModal({
    zone,
    open,
    onOpenChange,
}: UpdateZoneModalProps) {

    const [mode, setMode] =
        useState<UpdateMode>("paused");

    const [paused, setPaused] =
        useState(zone.paused ?? false);

    const [type, setType] =
        useState<ZoneType>(zone.type ?? "full");

    const [nameservers, setNameservers] =
        useState("");

    const [
        updateZone,
        { isLoading },
    ] = useUpdateCloudflareZoneMutation();

    useEffect(() => {

        if (open) {

            setMode("paused");

            setPaused(zone.paused ?? false);

            setType(zone.type ?? "full");

            setNameservers(
                (zone.vanityNameServers ?? []).join("\n")
            );
        }

    }, [open, zone]);

    const handleUpdate = async () => {

        let body: UpdateZoneRequest;

        switch (mode) {

            case "paused":

                body = { paused };

                break;

            case "type":

                body = { type };

                break;

            case "nameservers": {

                const validation =
                    vanityNameServersSchema.safeParse({
                        nameservers,
                    });

                if (!validation.success) {

                    toast.error(
                        "Enter valid nameserver hostnames"
                    );

                    return;
                }

                body = {

                    vanityNameServers: [

                        ...new Set(
                            nameservers
                                .split(/[\n,]+/)
                                .map((value) => value.trim())
                                .filter(Boolean)
                        ),

                    ],

                };

                break;
            }
        }

        if (!window.confirm(
            `Update ${mode} for ${zone.name}? `
            + "This may affect domain traffic or DNS behavior."
        )) {
            return;
        }

        try {

            await updateZone({

                accountId: zone.accountId,

                zoneId: zone.zoneId,

                body,

            }).unwrap();

            toast.success("Zone updated successfully");

            onOpenChange(false);

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to update zone"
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

                    <DialogTitle>
                        Update Zone
                    </DialogTitle>

                    <DialogDescription>
                        Manage configuration for {zone.name}.
                    </DialogDescription>

                </DialogHeader>

                <div className="space-y-5">

                    <div className="space-y-2">

                        <Label>Update Property</Label>

                        <Select
                            value={mode}
                            disabled={isLoading}
                            onValueChange={(value) =>
                                setMode(value as UpdateMode)
                            }
                        >

                            <SelectTrigger className="w-full">
                                <SelectValue />
                            </SelectTrigger>

                            <SelectContent>

                                <SelectItem value="paused">
                                    Pause / Resume Cloudflare
                                </SelectItem>

                                <SelectItem value="type">
                                    Zone Type
                                </SelectItem>

                                <SelectItem value="nameservers">
                                    Vanity Nameservers
                                </SelectItem>

                            </SelectContent>

                        </Select>

                    </div>

                    {mode === "paused" && (

                        <div className="flex items-center justify-between rounded-lg border p-4">

                            <div className="space-y-1">

                                <p className="font-medium">
                                    Pause Cloudflare
                                </p>

                                <p className="text-xs text-muted-foreground">

                                    Bypass Cloudflare proxy services.
                                    DNS service remains available.

                                </p>

                            </div>

                            <Switch
                                checked={paused}
                                onCheckedChange={setPaused}
                                disabled={isLoading}
                            />

                        </div>

                    )}

                    {mode === "type" && (

                        <div className="space-y-2">

                            <Label>Zone Type</Label>

                            <Select
                                value={type}
                                disabled={isLoading}
                                onValueChange={(value) =>
                                    setType(value as ZoneType)
                                }
                            >

                                <SelectTrigger className="w-full">
                                    <SelectValue />
                                </SelectTrigger>

                                <SelectContent>

                                    {ZONE_TYPE_OPTIONS.map((option) => (

                                        <SelectItem
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </SelectItem>

                                    ))}

                                </SelectContent>

                            </Select>

                        </div>

                    )}

                    {mode === "nameservers" && (

                        <div className="space-y-2">

                            <Label>Vanity Nameservers</Label>

                            <Textarea
                                rows={5}
                                value={nameservers}
                                disabled={isLoading}
                                placeholder={
                                    "ns1.example.com\nns2.example.com"
                                }
                                onChange={(event) =>
                                    setNameservers(event.target.value)
                                }
                            />

                            <p className="text-xs text-muted-foreground">

                                Enter one hostname per line.
                                An empty list requests removal.
                                Custom nameservers require eligible
                                Cloudflare configuration.

                            </p>

                        </div>

                    )}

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
                        disabled={isLoading}
                        onClick={handleUpdate}
                    >

                        {isLoading && (
                            <Loader2 className="size-4 animate-spin" />
                        )}

                        Save Changes

                    </Button>

                </DialogFooter>

            </DialogContent>

        </Dialog>
    );
}