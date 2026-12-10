import {
    Cpu,
    MemoryStick,
    HardDrive,
    Server,
    type LucideIcon,
} from "lucide-react";

import {
    AppSectionCard,
} from "@/components/common/AppSectionCard";

import {
    AppKeyValueTable,
} from "@/components/common/AppKeyValueTable";

import type {
    AivenService,
} from "../types/aivenService.types";


interface ServiceResourcesTabProps {
    service: AivenService;
}


function formatNumber(
    value: number | null | undefined,
): string {

    return value == null
        ? "—"
        : value.toLocaleString("en-IN");
}


function formatMemory(
    value: number | null | undefined,
): string {

    if (value == null) return "—";

    if (value < 1024) {
        return `${formatNumber(value)} MB`;
    }

    return `${(value / 1024).toLocaleString("en-IN", {
        maximumFractionDigits: 2,
    })} GiB`;
}


export function ServiceResourcesTab({
    service,
}: ServiceResourcesTabProps) {

    const totalCpu =
        service.nodeCount != null &&
        service.nodeCpuCount != null
            ? service.nodeCount * service.nodeCpuCount
            : null;


    const totalMemory =
        service.nodeCount != null &&
        service.nodeMemoryMb != null
            ? service.nodeCount * service.nodeMemoryMb
            : null;


    return (
        <div className="space-y-4">

            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">

                <ResourceCard
                    label="Nodes"
                    value={formatNumber(service.nodeCount)}
                    icon={Server}
                />

                <ResourceCard
                    label="CPU per Node"
                    value={formatNumber(service.nodeCpuCount)}
                    icon={Cpu}
                />

                <ResourceCard
                    label="Memory per Node"
                    value={formatMemory(service.nodeMemoryMb)}
                    icon={MemoryStick}
                />

                <ResourceCard
                    label="Disk Space"
                    value={formatMemory(service.diskSpaceMb)}
                    icon={HardDrive}
                />

            </div>


            <AppSectionCard
                title="Resource Specifications"
                icon={Server}
                description="Provisioned infrastructure reported by Aiven."
            >

                <AppKeyValueTable
                    items={[
                        {
                            id: "plan",
                            label: "Plan",
                            value: service.plan ?? "—",
                        },
                        {
                            id: "nodes",
                            label: "Node Count",
                            value: formatNumber(service.nodeCount),
                        },
                        {
                            id: "cpu",
                            label: "CPU per Node",
                            value: formatNumber(service.nodeCpuCount),
                        },
                        {
                            id: "memory",
                            label: "Memory per Node",
                            value: formatMemory(service.nodeMemoryMb),
                        },
                        {
                            id: "total-cpu",
                            label: "Estimated Total CPU",
                            value: formatNumber(totalCpu),
                        },
                        {
                            id: "total-memory",
                            label: "Estimated Total Memory",
                            value: formatMemory(totalMemory),
                        },
                        {
                            id: "disk",
                            label: "Reported Disk Space",
                            value: formatMemory(service.diskSpaceMb),
                        },
                    ]}
                />

            </AppSectionCard>


            <div className="rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground">

                These values represent provisioned resources,
                not real-time CPU, memory or disk utilization.
                Replication and service architecture may affect
                usable capacity.

            </div>

        </div>
    );
}


function ResourceCard({
    label,
    value,
    icon: Icon,
}: {
    label: string;
    value: string;
    icon: LucideIcon;
}) {

    return (
        <div className="flex items-center justify-between gap-3 rounded-lg border bg-card p-4">

            <div className="min-w-0 space-y-1">

                <p className="text-xs text-muted-foreground">
                    {label}
                </p>

                <p className="text-xl font-semibold tabular-nums">
                    {value}
                </p>

            </div>

            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">

                <Icon className="size-5 text-primary" />

            </div>

        </div>
    );
}