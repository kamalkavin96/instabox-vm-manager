import type { ReactNode } from "react";

import {
    Server,
    Building2,
    FolderKanban,
    Clock3,
    Network,
    Copy,
    Cpu,
    MemoryStick,
    HardDrive,
    Layers3,
    Settings2,
    ShieldCheck,
    Info,
    type LucideIcon,
} from "lucide-react";

import { Link } from "react-router-dom";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { aivenPaths } from "../../constants/aiven.paths";

import { ServiceTypeBadge } from "./ServiceTypeBadge";
import { ServiceStatusBadge } from "./ServiceStatusBadge";

import {
    formatServiceDate,
    formatMemory,
    formatBoolean,
    formatServicePrice,
} from "../utils/service.utils";

import type {
    AivenService,
} from "../types/aivenService.types";


// =============================================================
// SHARED INFORMATION COMPONENTS
// =============================================================

function InformationCard({
    title,
    icon: Icon,
    children,
}: {
    title: string;
    icon: LucideIcon;
    children: ReactNode;
}) {

    return (
        <section className="rounded-lg border bg-card">

            <div className="flex items-center gap-2 border-b px-4 py-3">

                <Icon className="size-4 text-muted-foreground" />

                <h3 className="text-sm font-semibold">
                    {title}
                </h3>

            </div>

            <div className="p-4">
                {children}
            </div>

        </section>
    );
}


function InformationField({
    label,
    children,
}: {
    label: string;
    children: ReactNode;
}) {

    return (
        <div className="
            grid grid-cols-1 gap-1 py-3
            sm:grid-cols-[160px_minmax(0,1fr)]
            sm:gap-3
        ">

            <dt className="text-xs font-medium text-muted-foreground">
                {label}
            </dt>

            <dd className="min-w-0 break-words text-sm">
                {children ?? "—"}
            </dd>

        </div>
    );
}


function CopyableValue({
    value,
}: {
    value?: string | null;
}) {

    if (!value) return <span>—</span>;

    async function handleCopy() {

        if (!value) return;

        try {
            await navigator.clipboard.writeText(value);
            toast.success("Copied to clipboard");
        } catch {
            toast.error("Unable to copy value");
        }
    }

    return (
        <div className="flex min-w-0 items-center gap-2">

            <span className="break-all font-mono text-xs">
                {value}
            </span>

            <Button
                variant="ghost"
                size="icon"
                className="size-6 shrink-0"
                aria-label="Copy value"
                onClick={handleCopy}
            >
                <Copy className="size-3.5 text-muted-foreground" />
            </Button>

        </div>
    );
}


function ResourceCard({
    label,
    value,
    icon: Icon,
    description,
}: {
    label: string;
    value: string | number;
    icon: LucideIcon;
    description: string;
}) {

    return (
        <div className="space-y-3 rounded-lg border bg-card p-4">

            <div className="flex items-center gap-2">

                <Icon className="size-4 text-muted-foreground" />

                <span className="text-xs font-medium text-muted-foreground">
                    {label}
                </span>

            </div>

            <p className="text-2xl font-semibold tabular-nums">
                {value}
            </p>

            <p className="text-xs text-muted-foreground">
                {description}
            </p>

        </div>
    );
}


// =============================================================
// OVERVIEW TAB
// =============================================================

export function ServiceOverview({
    service,
    usdToInr,
}: {
    service: AivenService;
    usdToInr?: number;
}) {

    return (
        <div className="
            grid grid-cols-1 items-start gap-4
            xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]
        ">

            <InformationCard
                title="Service Information"
                icon={Server}
            >

                <dl className="divide-y">

                    <InformationField label="Service Name">
                        <CopyableValue value={service.serviceName} />
                    </InformationField>

                    <InformationField label="Service Type">
                        <ServiceTypeBadge
                            serviceType={service.serviceType}
                        />
                    </InformationField>

                    <InformationField label="Version">
                        {service.serviceVersion || "—"}
                    </InformationField>

                    <InformationField label="State">
                        <ServiceStatusBadge state={service.state} />
                    </InformationField>

                    <InformationField label="Plan">
                        {service.plan || "—"}
                    </InformationField>

                    <InformationField label="Plan Price">
                        {formatServicePrice(
                            service.planPriceUsd,
                            usdToInr,
                        )}
                    </InformationField>

                    <InformationField label="Cloud">
                        {service.cloudName || "—"}
                    </InformationField>

                    <InformationField label="Cloud Description">
                        {service.cloudDescription || "—"}
                    </InformationField>

                    <InformationField label="Database ID">
                        <CopyableValue value={service.id} />
                    </InformationField>

                </dl>

            </InformationCard>


            <div className="space-y-4">

                <InformationCard
                    title="Parent Resources"
                    icon={Layers3}
                >

                    <div className="space-y-4">

                        <div className="space-y-1">

                            <p className="
                                flex items-center gap-1.5
                                text-xs text-muted-foreground
                            ">
                                <Building2 className="size-3.5" />
                                Organization
                            </p>

                            <Link
                                to={aivenPaths.organizationDetails(
                                    service.organizationId,
                                )}
                                className="
                                    break-all text-sm
                                    text-primary hover:underline
                                "
                            >
                                {service.organizationId}
                            </Link>

                        </div>

                        <div className="space-y-1">

                            <p className="
                                flex items-center gap-1.5
                                text-xs text-muted-foreground
                            ">
                                <FolderKanban className="size-3.5" />
                                Project
                            </p>

                            <Link
                                to={aivenPaths.projectDetails(
                                    service.projectId,
                                )}
                                className="text-sm text-primary hover:underline"
                            >
                                {service.projectId}
                            </Link>

                        </div>

                    </div>

                </InformationCard>


                <InformationCard
                    title="Timestamps"
                    icon={Clock3}
                >

                    <dl className="divide-y">

                        <InformationField label="Created in Aiven">
                            {formatServiceDate(service.createTime)}
                        </InformationField>

                        <InformationField label="Updated in Aiven">
                            {formatServiceDate(service.updateTime)}
                        </InformationField>

                        <InformationField label="First Used">
                            {formatServiceDate(service.firstUseTime)}
                        </InformationField>

                        <InformationField label="Last Synced">
                            {formatServiceDate(service.syncedAt)}
                        </InformationField>

                        <InformationField label="Registered Locally">
                            {formatServiceDate(service.createdAt)}
                        </InformationField>

                        <InformationField label="Updated Locally">
                            {formatServiceDate(service.updatedAt)}
                        </InformationField>

                    </dl>

                </InformationCard>

            </div>

        </div>
    );
}


// =============================================================
// CONNECTION TAB
// =============================================================

export function ServiceConnection({
    service,
}: {
    service: AivenService;
}) {

    return (
        <div className="space-y-4">

            <InformationCard
                title="Connection Information"
                icon={Network}
            >

                <dl className="divide-y">

                    <InformationField label="Service Type">
                        <ServiceTypeBadge
                            serviceType={service.serviceType}
                        />
                    </InformationField>

                    <InformationField label="Host">
                        <CopyableValue value={service.host} />
                    </InformationField>

                    <InformationField label="Port">
                        <CopyableValue
                            value={
                                service.port !== null
                                    ? String(service.port)
                                    : null
                            }
                        />
                    </InformationField>

                    <InformationField label="Endpoint">
                        <CopyableValue
                            value={
                                service.host && service.port
                                    ? `${service.host}:${service.port}`
                                    : null
                            }
                        />
                    </InformationField>

                </dl>

            </InformationCard>


            <div className="
                flex items-start gap-3 rounded-lg
                border bg-card p-4
            ">

                <ShieldCheck className="
                    size-5 shrink-0 text-green-600 dark:text-green-400
                " />

                <div className="space-y-1">

                    <p className="text-sm font-medium">
                        Protected Connection Credentials
                    </p>

                    <p className="text-xs text-muted-foreground">
                        Passwords, API tokens, private keys and
                        other sensitive credentials are not exposed
                        through the common service details API.
                    </p>

                </div>

            </div>

        </div>
    );
}


// =============================================================
// RESOURCES TAB
// =============================================================

export function ServiceResources({
    service,
}: {
    service: AivenService;
}) {

    return (
        <div className="space-y-4">

            <div className="
                grid grid-cols-1 gap-3
                sm:grid-cols-2 xl:grid-cols-4
            ">

                <ResourceCard
                    label="Nodes"
                    value={service.nodeCount ?? "—"}
                    icon={Layers3}
                    description="Configured service nodes"
                />

                <ResourceCard
                    label="CPU"
                    value={
                        service.nodeCpuCount !== null
                            ? `${service.nodeCpuCount} vCPU`
                            : "—"
                    }
                    icon={Cpu}
                    description="Configured CPU per node"
                />

                <ResourceCard
                    label="Memory"
                    value={formatMemory(service.nodeMemoryMb)}
                    icon={MemoryStick}
                    description="Configured memory per node"
                />

                <ResourceCard
                    label="Disk"
                    value={formatMemory(service.diskSpaceMb)}
                    icon={HardDrive}
                    description="Reported disk allocation"
                />

            </div>


            <div className="
                flex items-start gap-2
                rounded-lg border bg-card p-4
            ">

                <Info className="size-4 shrink-0 text-muted-foreground" />

                <p className="text-xs text-muted-foreground">
                    These values represent synchronized resource
                    configuration, not real-time CPU, memory or disk usage.
                </p>

            </div>

        </div>
    );
}


// =============================================================
// CONFIGURATION TAB
// =============================================================

export function ServiceConfiguration({
    service,
}: {
    service: AivenService;
}) {

    return (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">

            <InformationCard
                title="Service Configuration"
                icon={Settings2}
            >

                <dl className="divide-y">

                    <InformationField label="Termination Protection">
                        {formatBoolean(service.terminationProtection)}
                    </InformationField>

                    <InformationField label="Enhanced Logging">
                        {formatBoolean(service.enhancedLogging)}
                    </InformationField>

                    <InformationField label="Service Version">
                        {service.serviceVersion || "—"}
                    </InformationField>

                    <InformationField label="Service Plan">
                        {service.plan || "—"}
                    </InformationField>

                </dl>

            </InformationCard>


            <InformationCard
                title="Maintenance"
                icon={Clock3}
            >

                <dl className="divide-y">

                    <InformationField label="Maintenance">
                        {formatBoolean(service.maintenanceEnabled)}
                    </InformationField>

                    <InformationField label="Maintenance Day">
                        {service.maintenanceDay || "—"}
                    </InformationField>

                    <InformationField label="Maintenance Time">
                        {service.maintenanceTime || "—"}
                    </InformationField>

                </dl>

            </InformationCard>

        </div>
    );
}