import {
    Monitor,
    Copy,
    ArrowRight,
    Network,
    Clock,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import {
    Card,
    CardHeader,
    CardContent,
    CardFooter,
} from "@/components/ui/card";

import type { TailscaleDevice }
    from "../types/tailscaleDevice.types";

import TailscaleDeviceStatusBadge
    from "./TailscaleDeviceStatusBadge";

interface Props {
    device: TailscaleDevice;
    accountName?: string;
}

export default function TailscaleDeviceCard({
    device,
    accountName,
}: Props) {

    const navigate = useNavigate();

    const copy = async (value: string) => {

        try {
            await navigator.clipboard.writeText(value);
            toast.success("Copied");
        } catch {
            toast.error("Unable to copy");
        }
    };

    return (
        <Card className="transition-shadow hover:shadow-md">

            <CardHeader>

                <div className="flex items-start justify-between gap-3">

                    <div className="flex min-w-0 items-center gap-3">

                        <div className="rounded-lg bg-muted p-3">
                            <Monitor className="size-6" />
                        </div>

                        <div className="min-w-0">

                            <h3 className="truncate font-semibold">
                                {device.hostname ??
                                 device.name ??
                                 device.deviceId}
                            </h3>

                            <p className="text-xs text-muted-foreground">
                                {accountName ?? `Account ${device.accountId}`}
                            </p>

                        </div>

                    </div>

                    <TailscaleDeviceStatusBadge
                        authorized={device.authorized}
                        expiresAt={device.expiresAt}
                        keyExpiryDisabled={device.keyExpiryDisabled}
                    />

                </div>

            </CardHeader>

            <CardContent className="space-y-4">

                <div className="rounded-lg border bg-muted/30 p-3">

                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Network className="size-4" />
                        Tailscale IPv4
                    </div>

                    <div className="mt-2 flex items-center justify-between">

                        <span className="font-mono text-lg font-semibold">
                            {device.ipv4 ?? "—"}
                        </span>

                        {device.ipv4 && (
                            <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => copy(device.ipv4!)}
                            >
                                <Copy className="size-4" />
                            </Button>
                        )}

                    </div>

                </div>

                <div className="space-y-2 text-sm">

                    <div className="flex justify-between">
                        <span className="text-muted-foreground">
                            Operating System
                        </span>
                        <span>{device.os ?? "Unknown"}</span>
                    </div>

                    <div className="flex justify-between">
                        <span className="text-muted-foreground">
                            Client Version
                        </span>
                        <span>{device.clientVersion ?? "—"}</span>
                    </div>

                    <div className="flex justify-between">
                        <span className="text-muted-foreground">
                            Key Expiry
                        </span>
                        <span>
                            {device.keyExpiryDisabled === null
                                ? "Unknown"
                                : device.keyExpiryDisabled
                                    ? "Disabled"
                                    : "Enabled"}
                        </span>
                    </div>

                </div>

                <div className="flex flex-wrap gap-1">

                    {device.tags?.map(tag => (
                        <Badge key={tag} variant="secondary">
                            {tag}
                        </Badge>
                    ))}

                    {device.updateAvailable && (
                        <Badge variant="outline">
                            Update Available
                        </Badge>
                    )}

                </div>

                <div className="flex items-center gap-2 text-xs text-muted-foreground">

                    <Clock className="size-3" />

                    Last seen: {
                        device.lastSeen
                            ? new Date(device.lastSeen).toLocaleString()
                            : "Unknown"
                    }

                </div>

            </CardContent>

            <CardFooter className="border-t pt-4">

                <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => navigate(
                        `/tailscale/devices/${device.accountId}/${encodeURIComponent(device.deviceId)}`
                    )}
                >
                    Manage Device
                    <ArrowRight className="size-4" />
                </Button>

            </CardFooter>

        </Card>
    );
}