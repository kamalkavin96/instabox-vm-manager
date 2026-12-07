import { useNavigate } from "react-router-dom";

import {
    Server,
    Cpu,
    MemoryStick,
    Globe2,
    Copy,
    ArrowUpRight,
} from "lucide-react";

import {
    Card,
    CardHeader,
    CardContent,
    CardFooter,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";

import type {
    OracleInstance,
} from "../types/instance.types";

import {
    copyToClipboard,
} from "../../tenancies/utils/tenancy.utils";

import InstanceStatusBadge from "./InstanceStatusBadge";

export default function InstanceCard({
    instance,
}: {
    instance: OracleInstance;
}) {

    const navigate = useNavigate();

    return (
        <Card className="flex h-full flex-col transition-shadow hover:shadow-md">

            <CardHeader>

                <div className="flex items-start gap-3">

                    <div className="rounded-xl bg-red-500/10 p-3">
                        <Server className="size-6 text-red-600" />
                    </div>

                    <div className="min-w-0 flex-1">

                        <h3 className="truncate font-semibold">
                            {instance.displayName}
                        </h3>

                        <p className="text-xs text-muted-foreground">
                            {instance.shape}
                        </p>

                    </div>

                    <InstanceStatusBadge
                        status={instance.lifecycleState}
                    />

                </div>

            </CardHeader>

            <CardContent className="flex-1 space-y-4">

                <div className="grid grid-cols-2 gap-3">

                    <div className="rounded-lg border p-3">

                        <Cpu className="mb-2 size-4 text-muted-foreground" />

                        <p className="text-lg font-semibold">
                            {instance.ocpus ?? "—"}
                        </p>

                        <p className="text-xs text-muted-foreground">
                            OCPUs
                        </p>

                    </div>

                    <div className="rounded-lg border p-3">

                        <MemoryStick className="mb-2 size-4 text-muted-foreground" />

                        <p className="text-lg font-semibold">
                            {instance.memoryInGBs ?? "—"} GB
                        </p>

                        <p className="text-xs text-muted-foreground">
                            Memory
                        </p>

                    </div>

                </div>

                <div className="flex items-center gap-2 text-sm">

                    <Globe2 className="size-4 text-muted-foreground" />

                    {instance.region}

                </div>

                <IpField
                    label="Public IP"
                    value={instance.publicIp}
                />

                <IpField
                    label="Private IP"
                    value={instance.privateIp}
                />

                {!instance.networkDetailsAvailable && (
                    <p className="text-xs text-amber-600">
                        Network information may be unavailable or stale.
                    </p>
                )}

            </CardContent>

            <CardFooter className="border-t pt-4">

                <Button
                    className="w-full"
                    variant="outline"
                    onClick={() =>
                        navigate(
                            `/oracle/instances/${encodeURIComponent(instance.tenancyId)}/${encodeURIComponent(instance.instanceId)}`,
                        )
                    }
                >
                    Manage Instance
                    <ArrowUpRight className="size-4" />
                </Button>

            </CardFooter>

        </Card>
    );
}

function IpField({
    label,
    value,
}: {
    label: string;
    value: string | null;
}) {

    return (
        <div className="flex items-center justify-between gap-2">

            <span className="text-xs text-muted-foreground">
                {label}
            </span>

            <div className="flex items-center gap-1">

                <code className="text-xs">
                    {value ?? "Not available"}
                </code>

                {value && (

                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-7"
                        onClick={() =>
                            void copyToClipboard(value, label)
                        }
                    >
                        <Copy className="size-3" />
                    </Button>

                )}

            </div>

        </div>
    );
}