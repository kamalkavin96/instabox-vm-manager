import type { ReactNode } from "react";

import {
    Cpu,
    MemoryStick,
    HardDrive,
    Database,
} from "lucide-react";

import type { Machine } from "../types/machine.types";

import {
    formatMemory,
    formatDateTime,
} from "../utils/machine.utils";

import AppCopyButton from "@/components/common/AppCopyButton";
import MachineStatusBadge from "./MachineStatusBadge";

interface MachineOverviewProps {
    machine: Machine;
}

interface DetailItemProps {
    label: string;
    value?: ReactNode;
}

function DetailItem({
    label,
    value,
}: Readonly<DetailItemProps>) {

    return (
        <div className="grid grid-cols-[minmax(100px,1fr)_minmax(0,1.4fr)] items-start gap-3 border-b border-border py-2.5 last:border-b-0">

            <dt className="text-xs text-muted-foreground">
                {label}
            </dt>

            <dd className="min-w-0 break-all text-sm font-medium">
                {value ?? "-"}
            </dd>

        </div>
    );
}

interface DetailSectionProps {
    title: string;
    children: ReactNode;
}

function DetailSection({
    title,
    children,
}: Readonly<DetailSectionProps>) {

    return (
        <section className="min-w-0 rounded-md border border-border">

            <div className="border-b border-border bg-muted px-4 py-3">

                <h2 className="text-sm font-semibold">
                    {title}
                </h2>

            </div>

            <dl className="px-4 py-2">
                {children}
            </dl>

        </section>
    );
}

const formatBoolean = (
    value?: boolean | null
): string => {

    if (value === undefined || value === null) {
        return "-";
    }

    return value ? "Yes" : "No";
};

export default function MachineOverview({
    machine,
}: Readonly<MachineOverviewProps>) {

    const specifications = [
        {
            title: "CPU",
            value: machine.vcpus != null
                ? `${machine.vcpus} vCPU`
                : "-",
            icon: Cpu,
        },
        {
            title: "Memory",
            value: formatMemory(machine.memMiB),
            icon: MemoryStick,
        },
        {
            title: "Root Disk",
            value: machine.rootDiskGiB != null
                ? `${machine.rootDiskGiB} GiB`
                : "-",
            icon: HardDrive,
        },
        {
            title: "Persistent Disk",
            value: machine.persistentDiskGiB != null
                ? `${machine.persistentDiskGiB} GiB`
                : "-",
            icon: Database,
        },
    ];

    return (
        <div className="space-y-5">

            {/* Specifications */}
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">

                {specifications.map((item) => {

                    const Icon = item.icon;

                    return (

                        <div
                            key={item.title}
                            className="rounded-md border border-border p-4"
                        >

                            <div className="flex items-center justify-between">

                                <span className="text-xs font-medium text-muted-foreground">
                                    {item.title}
                                </span>

                                <Icon className="size-4 text-muted-foreground" />

                            </div>

                            <div className="mt-2 text-2xl font-semibold">
                                {item.value}
                            </div>

                        </div>

                    );

                })}

            </div>

            {/* Machine information */}
            <div className="grid gap-4 xl:grid-cols-2">

                <DetailSection title="Machine Information">

                    <DetailItem
                        label="Database ID"
                        value={machine.id}
                    />

                    <DetailItem
                        label="Machine ID"
                        value={
                            <div className="flex items-center gap-1">

                                <span className="break-all font-mono text-xs">
                                    {machine.machineId}
                                </span>

                                <AppCopyButton
                                    value={machine.machineId}
                                    label="Machine ID"
                                />

                            </div>
                        }
                    />

                    <DetailItem
                        label="Machine Name"
                        value={machine.name}
                    />

                    <DetailItem
                        label="Organization ID"
                        value={machine.organizationId}
                    />

                    <DetailItem
                        label="Template"
                        value={machine.templateId}
                    />

                    <DetailItem
                        label="Template Version"
                        value={machine.templateVersion}
                    />

                    <DetailItem
                        label="Template Digest"
                        value={machine.templateDigest}
                    />

                    <DetailItem
                        label="Guest User"
                        value={machine.guestUser}
                    />

                    <DetailItem
                        label="Revision"
                        value={machine.revision}
                    />

                    <DetailItem
                        label="Operation ID"
                        value={machine.operationId}
                    />

                </DetailSection>

                {/* Runtime information */}
                <DetailSection title="Runtime Information">

                    <DetailItem
                        label="Current State"
                        value={
                            <MachineStatusBadge
                                state={machine.state}
                            />
                        }
                    />

                    <DetailItem
                        label="Desired State"
                        value={
                            <MachineStatusBadge
                                state={machine.desiredState}
                            />
                        }
                    />

                    <DetailItem
                        label="Runtime Ready"
                        value={formatBoolean(machine.runtimeReady)}
                    />

                    <DetailItem
                        label="Processes Preserved"
                        value={formatBoolean(machine.processesPreserved)}
                    />

                    <DetailItem
                        label="Vault Enabled"
                        value={formatBoolean(machine.vault)}
                    />

                    <DetailItem
                        label="Free Plan"
                        value={formatBoolean(machine.free)}
                    />

                    <DetailItem
                        label="OOM Kills"
                        value={machine.oomKills}
                    />

                    <DetailItem
                        label="Snapshot Sequence"
                        value={machine.snapshotSeq}
                    />

                    <DetailItem
                        label="Auto Suspend"
                        value={
                            machine.autoSuspendAfterSeconds != null
                                ? `${machine.autoSuspendAfterSeconds} seconds`
                                : "-"
                        }
                    />

                    <DetailItem
                        label="Maximum Run Time"
                        value={
                            machine.maxRunMinutes != null
                                ? `${machine.maxRunMinutes} minutes`
                                : "-"
                        }
                    />

                </DetailSection>

                {/* Storage information */}
                <DetailSection title="Storage Information">

                    <DetailItem
                        label="Storage Size"
                        value={
                            machine.storageSizeGiB != null
                                ? `${machine.storageSizeGiB} GiB`
                                : "-"
                        }
                    />

                    <DetailItem
                        label="Mount Path"
                        value={machine.storageMountPath}
                    />

                    <DetailItem
                        label="Persistent Storage"
                        value={formatBoolean(machine.storagePersistent)}
                    />

                    <DetailItem
                        label="Storage Synced"
                        value={formatBoolean(machine.storageSynced)}
                    />

                </DetailSection>

                {/* Timestamp information */}
                <DetailSection title="Timestamps">

                    <DetailItem
                        label="Created At"
                        value={formatDateTime(machine.machineCreatedAt)}
                    />

                    <DetailItem
                        label="Updated At"
                        value={formatDateTime(machine.machineUpdatedAt)}
                    />

                    <DetailItem
                        label="Run Started At"
                        value={formatDateTime(machine.runStartedAt)}
                    />

                    <DetailItem
                        label="Ready At"
                        value={formatDateTime(machine.readyAt)}
                    />

                    <DetailItem
                        label="Cooldown Until"
                        value={formatDateTime(machine.cooldownUntil)}
                    />

                    <DetailItem
                        label="Last Synced"
                        value={formatDateTime(machine.syncedAt)}
                    />

                </DetailSection>

            </div>

            {/* Metadata */}
            <section className="rounded-md border border-border">

                <div className="flex items-center justify-between border-b border-border bg-muted px-4 py-3">

                    <h2 className="text-sm font-semibold">
                        Metadata (JSON)
                    </h2>

                    <AppCopyButton
                        value={JSON.stringify(
                            machine.metadata ?? {},
                            null,
                            2
                        )}
                        label="Metadata"
                    />

                </div>

                <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-all p-4 font-mono text-xs">

                    {JSON.stringify(
                        machine.metadata ?? {},
                        null,
                        2
                    )}

                </pre>

            </section>

        </div>
    );
}