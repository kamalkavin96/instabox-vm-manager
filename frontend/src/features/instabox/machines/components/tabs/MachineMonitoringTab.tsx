import {
    Activity,
    Cpu,
    MemoryStick,
    HardDrive,
    AlertTriangle,
    Clock,
} from "lucide-react";

import type { Machine } from "../../types/machine.types";

import { Panel } from "./WorkspaceShared";

interface Props {
    machine: Machine;
}

export default function MachineMonitoringTab({
    machine,
}: Readonly<Props>) {

    const metrics = [
        {
            label: "Runtime",
            value: machine.runtimeReady === true
                ? "Ready"
                : machine.runtimeReady === false
                    ? "Not Ready"
                    : "Unknown",
            icon: Activity,
            color: "text-emerald-600 dark:text-emerald-400",
        },
        {
            label: "CPU Capacity",
            value: machine.vcpus != null
                ? `${machine.vcpus} vCPU`
                : "-",
            icon: Cpu,
            color: "text-blue-600 dark:text-blue-400",
        },
        {
            label: "Memory Capacity",
            value: machine.memMiB != null
                ? `${(machine.memMiB / 1024).toFixed(1)} GiB`
                : "-",
            icon: MemoryStick,
            color: "text-violet-600 dark:text-violet-400",
        },
        {
            label: "Persistent Storage",
            value: machine.persistentDiskGiB != null
                ? `${machine.persistentDiskGiB} GiB`
                : "-",
            icon: HardDrive,
            color: "text-amber-600 dark:text-amber-400",
        },
        {
            label: "OOM Kills",
            value: machine.oomKills ?? "-",
            icon: AlertTriangle,
            color: "text-destructive",
        },
        {
            label: "Last Synchronized",
            value: machine.syncedAt
                ? new Date(machine.syncedAt).toLocaleString("en-IN")
                : "-",
            icon: Clock,
            color: "text-muted-foreground",
        },
    ];

    return (
        <div className="space-y-3">

            <Panel title="Machine Runtime Snapshot">

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">

                    {metrics.map((metric) => {

                        const Icon = metric.icon;

                        return (
                            <div
                                key={metric.label}
                                className="
                                    flex items-center gap-3
                                    rounded-md border bg-card p-3
                                "
                            >
                                <div className="flex size-9 items-center justify-center rounded-md bg-muted/50">

                                    <Icon className={`size-5 ${metric.color}`} />

                                </div>

                                <div className="min-w-0">

                                    <p className="text-xs text-muted-foreground">
                                        {metric.label}
                                    </p>

                                    <p className="mt-1 text-sm font-semibold">
                                        {metric.value}
                                    </p>

                                </div>
                            </div>
                        );
                    })}

                </div>

            </Panel>

            <Panel title="Live Resource Utilization">

                <div className="
                    flex min-h-48 flex-col items-center
                    justify-center gap-2
                ">
                    <Activity className="size-8 text-muted-foreground" />

                    <p className="text-sm font-medium">
                        Live Monitoring
                    </p>

                    <p className="text-xs text-muted-foreground">
                        Live CPU, memory, disk and network metrics require
                        the monitoring API.
                    </p>

                </div>

            </Panel>

        </div>
    );
}