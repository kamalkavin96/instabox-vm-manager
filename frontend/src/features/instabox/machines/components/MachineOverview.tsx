import { useState, type ReactNode } from "react";

import {
    Cpu,
    MemoryStick,
    HardDrive,
    Database,
    Server,
    Activity,
    Clock,
    Code2,
    CheckCircle2,
    XCircle,
    ChevronDown,
    ChevronRight,
    Layers,
    type LucideIcon,
} from "lucide-react";

import type { Machine } from "../types/machine.types";

import {
    formatMemory,
    formatDateTime,
} from "../utils/machine.utils";

import { Button } from "@/components/ui/button";
import AppCopyButton from "@/components/common/AppCopyButton";

import MachineStatusBadge from "./MachineStatusBadge";
import { Panel } from "./tabs/WorkspaceShared";

// ###################################################
// Types
// ###################################################

interface MachineOverviewProps {
    machine: Machine;
}

interface DetailItemProps {
    label: string;
    value?: ReactNode;
}

interface CopyValueProps {
    value?: string | null;
    label: string;
}

interface BooleanStatusProps {
    value?: boolean | null;
}

interface SpecificationCardProps {
    title: string;
    value: ReactNode;
    icon: LucideIcon;
    iconClassName: string;
}

// ###################################################
// Detail Item
// ###################################################

function DetailItem({
    label,
    value,
}: Readonly<DetailItemProps>) {

    return (
        <div className="
            grid grid-cols-[minmax(100px,1fr)_minmax(0,1.4fr)]
            items-center gap-2
            border-b border-border/60
            py-1.5 last:border-b-0
        ">

            <dt className="text-xs text-muted-foreground">
                {label}
            </dt>

            <dd className="
                min-w-0 break-words text-xs font-medium
            ">
                {value ?? "-"}
            </dd>

        </div>
    );
}

// ###################################################
// Copyable Value
// ###################################################

function CopyValue({
    value,
    label,
}: Readonly<CopyValueProps>) {

    if (!value) return <span>-</span>;

    return (
        <div className="flex min-w-0 items-center gap-1">

            <span className="min-w-0 break-all font-mono text-xs">
                {value}
            </span>

            <div className="shrink-0">
                <AppCopyButton
                    value={value}
                    label={label}
                />
            </div>

        </div>
    );
}

// ###################################################
// Boolean Status
// ###################################################

function BooleanStatus({
    value,
}: Readonly<BooleanStatusProps>) {

    if (value == null) {
        return <span className="text-muted-foreground">-</span>;
    }

    const Icon = value ? CheckCircle2 : XCircle;

    return (
        <span className={`
            inline-flex items-center gap-1.5 text-xs font-medium
            ${value
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-muted-foreground"}
        `}>

            <Icon className="size-3.5" />

            {value ? "Yes" : "No"}

        </span>
    );
}

// ###################################################
// Specification Card
// ###################################################

function SpecificationCard({
    title,
    value,
    icon: Icon,
    iconClassName,
}: Readonly<SpecificationCardProps>) {

    return (
        <div className="
            flex min-w-0 items-center gap-2.5
            rounded-md border border-border bg-card p-3
        ">

            <div className={`
                flex size-9 shrink-0 items-center
                justify-center rounded-md
                ${iconClassName}
            `}>

                <Icon className="size-4" />

            </div>

            <div className="min-w-0">

                <p className="text-xs text-muted-foreground">
                    {title}
                </p>

                <p className="
                    mt-0.5 text-lg font-semibold
                    tracking-tight tabular-nums
                ">
                    {value}
                </p>

            </div>

        </div>
    );
}

// ###################################################
// Machine Overview
// ###################################################

export default function MachineOverview({
    machine,
}: Readonly<MachineOverviewProps>) {

    const [metadataOpen, setMetadataOpen] = useState(false);

    const metadata = JSON.stringify(
        machine.metadata ?? {},
        null,
        2
    );

    const specifications = [
        {
            title: "CPU",
            value: machine.vcpus != null
                ? `${machine.vcpus} vCPU`
                : "-",
            icon: Cpu,
            iconClassName: `
                bg-blue-50 text-blue-600
                dark:bg-blue-950/50 dark:text-blue-400
            `,
        },
        {
            title: "Memory",
            value: formatMemory(machine.memMiB),
            icon: MemoryStick,
            iconClassName: `
                bg-violet-50 text-violet-600
                dark:bg-violet-950/50 dark:text-violet-400
            `,
        },
        {
            title: "Root Disk",
            value: machine.rootDiskGiB != null
                ? `${machine.rootDiskGiB} GiB`
                : "-",
            icon: HardDrive,
            iconClassName: `
                bg-amber-50 text-amber-600
                dark:bg-amber-950/50 dark:text-amber-400
            `,
        },
        {
            title: "Persistent Disk",
            value: machine.persistentDiskGiB != null
                ? `${machine.persistentDiskGiB} GiB`
                : "-",
            icon: Database,
            iconClassName: `
                bg-emerald-50 text-emerald-600
                dark:bg-emerald-950/50 dark:text-emerald-400
            `,
        },
    ];

    return (
        <div className="space-y-3">

            {/* Resource Specifications */}

            <div className="
                grid grid-cols-2 gap-3 xl:grid-cols-4
            ">

                {specifications.map((item) => (
                    <SpecificationCard
                        key={item.title}
                        {...item}
                    />
                ))}

            </div>

            {/* Independent Columns */}

            <div className="
                grid items-start gap-3 lg:grid-cols-2
            ">

                {/* ########################################
                    Left Column
                ######################################## */}

                <div className="min-w-0 space-y-3">

                    {/* Machine Information */}

                    <Panel
                        title="Machine Information"
                        actions={
                            <Server className="size-4 text-muted-foreground" />
                        }
                    >

                        <dl>

                            <DetailItem
                                label="Database ID"
                                value={machine.id}
                            />

                            <DetailItem
                                label="Machine ID"
                                value={
                                    <CopyValue
                                        value={machine.machineId}
                                        label="Machine ID"
                                    />
                                }
                            />

                            <DetailItem
                                label="Machine Name"
                                value={machine.name}
                            />

                            <DetailItem
                                label="Organization ID"
                                value={
                                    <CopyValue
                                        value={machine.organizationId}
                                        label="Organization ID"
                                    />
                                }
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
                                value={
                                    <CopyValue
                                        value={machine.operationId}
                                        label="Operation ID"
                                    />
                                }
                            />

                        </dl>

                    </Panel>

                    {/* Template Information */}

                    <Panel
                        title="Template Information"
                        actions={
                            <Layers className="size-4 text-muted-foreground" />
                        }
                    >

                        <dl>

                            <DetailItem
                                label="Template ID"
                                value={
                                    <CopyValue
                                        value={machine.templateId}
                                        label="Template ID"
                                    />
                                }
                            />

                            <DetailItem
                                label="Template Version"
                                value={machine.templateVersion}
                            />

                            <DetailItem
                                label="Template Digest"
                                value={
                                    <CopyValue
                                        value={machine.templateDigest}
                                        label="Template Digest"
                                    />
                                }
                            />

                        </dl>

                    </Panel>

                    {/* Storage Information */}

                    <Panel
                        title="Storage Information"
                        actions={
                            <Database className="size-4 text-muted-foreground" />
                        }
                    >

                        <dl>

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
                                value={
                                    <CopyValue
                                        value={machine.storageMountPath}
                                        label="Mount Path"
                                    />
                                }
                            />

                            <DetailItem
                                label="Persistent Storage"
                                value={
                                    <BooleanStatus
                                        value={machine.storagePersistent}
                                    />
                                }
                            />

                            <DetailItem
                                label="Storage Synced"
                                value={
                                    <BooleanStatus
                                        value={machine.storageSynced}
                                    />
                                }
                            />

                        </dl>

                    </Panel>

                </div>

                {/* ########################################
                    Right Column
                ######################################## */}

                <div className="min-w-0 space-y-3">

                    {/* Runtime Information */}

                    <Panel
                        title="Runtime Information"
                        actions={
                            <Activity className="size-4 text-muted-foreground" />
                        }
                    >

                        <dl>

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
                                value={
                                    <BooleanStatus
                                        value={machine.runtimeReady}
                                    />
                                }
                            />

                            <DetailItem
                                label="Processes Preserved"
                                value={
                                    <BooleanStatus
                                        value={machine.processesPreserved}
                                    />
                                }
                            />

                            <DetailItem
                                label="Vault Enabled"
                                value={
                                    <BooleanStatus
                                        value={machine.vault}
                                    />
                                }
                            />

                            <DetailItem
                                label="Free Plan"
                                value={
                                    <BooleanStatus
                                        value={machine.free}
                                    />
                                }
                            />

                            <DetailItem
                                label="OOM Kills"
                                value={
                                    <span className={
                                        (machine.oomKills ?? 0) > 0
                                            ? "font-semibold text-destructive"
                                            : ""
                                    }>
                                        {machine.oomKills ?? "-"}
                                    </span>
                                }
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

                        </dl>

                    </Panel>

                    {/* Timestamps */}

                    <Panel
                        title="Timestamps"
                        actions={
                            <Clock className="size-4 text-muted-foreground" />
                        }
                    >

                        <dl>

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

                        </dl>

                    </Panel>

                </div>

            </div>

            {/* Metadata */}

            <section className="
                min-w-0 overflow-hidden rounded-md
                border border-border bg-card
            ">

                <div className="
                    flex items-center justify-between
                    gap-2 px-3 py-1.5
                ">

                    <Button
                        variant="ghost"
                        className="
                            h-8 min-w-0 flex-1 justify-start
                            gap-2 px-1 hover:bg-transparent
                        "
                        aria-expanded={metadataOpen}
                        onClick={() =>
                            setMetadataOpen((previous) => !previous)
                        }
                    >

                        {metadataOpen ? (
                            <ChevronDown className="size-4 text-muted-foreground" />
                        ) : (
                            <ChevronRight className="size-4 text-muted-foreground" />
                        )}

                        <Code2 className="size-4 text-muted-foreground" />

                        <span className="text-sm font-semibold">
                            Metadata
                        </span>

                        <span className="
                            rounded border border-border bg-muted
                            px-1.5 py-0.5 text-[10px]
                            text-muted-foreground
                        ">
                            JSON
                        </span>

                    </Button>

                    <AppCopyButton
                        value={metadata}
                        label="Machine Metadata"
                    />

                </div>

                {metadataOpen && (

                    <pre className="
                        max-h-80 overflow-auto border-t
                        border-border bg-muted/30
                        p-3 font-mono text-xs leading-relaxed
                    ">
                        {metadata}
                    </pre>

                )}

            </section>

        </div>
    );
}