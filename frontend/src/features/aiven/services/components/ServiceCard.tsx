import type { ReactNode } from "react";

import {
    Database,
    Workflow,
    Search,
    Zap,
    Server,
    Cpu,
    MemoryStick,
    HardDrive,
    Cloud,
    ShieldCheck,
    ArrowUpRight,
} from "lucide-react";

import { Link } from "react-router-dom";

import {
    AivenServiceStatusBadge,
} from "../../components/AivenServiceStatusBadge";

import {
    AivenServiceTypeBadge,
} from "../../components/AivenServiceTypeBadge";

import {
    formatServiceMemory,
    formatServiceDisk,
    getServiceDetailsPath,
    normalizeServiceType,
} from "../utils/aivenService.utils";

import type {
    AivenService,
} from "../types/aivenService.types";


interface ServiceCardProps {
    service: AivenService;
    actions?: ReactNode;
}


function getServiceIcon(serviceType: string) {

    switch (normalizeServiceType(serviceType)) {

        case "pg":
            return Database;

        case "kafka":
            return Workflow;

        case "opensearch":
            return Search;

        case "valkey":
            return Zap;

        default:
            return Server;
    }
}


export function ServiceCard({
    service,
    actions,
}: ServiceCardProps) {

    const Icon = getServiceIcon(service.serviceType);


    return (
        <article className="flex min-w-0 flex-col overflow-hidden rounded-lg border bg-card text-card-foreground shadow-sm transition-colors hover:border-primary/40">

            {/* Header */}

            <div className="flex items-start gap-3 p-4">

                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-muted">

                    <Icon className="size-5 text-primary" />

                </div>


                <div className="min-w-0 flex-1">

                    <Link
                        to={getServiceDetailsPath(service.id)}
                        className="block truncate font-semibold hover:text-primary hover:underline"
                        title={service.serviceName}
                    >
                        {service.serviceName}
                    </Link>

                    <p
                        className="truncate text-xs text-muted-foreground"
                        title={service.projectId}
                    >
                        {service.projectId}
                    </p>

                </div>

                {actions}

            </div>


            {/* Service type and state */}

            <div className="flex flex-wrap items-center gap-2 px-4 pb-4">

                <AivenServiceTypeBadge
                    type={service.serviceType}
                />

                <AivenServiceStatusBadge
                    status={service.state}
                />

                {service.terminationProtection === true && (

                    <span
                        title="Termination protection enabled"
                        className="text-emerald-600 dark:text-emerald-400"
                    >
                        <ShieldCheck className="size-4" />
                    </span>

                )}

            </div>


            {/* Resources */}

            <div className="grid grid-cols-3 divide-x border-y bg-muted/20">

                <ResourceItem
                    icon={<Cpu className="size-4" />}
                    label="CPU / Node"
                    value={
                        service.nodeCpuCount == null
                            ? "—"
                            : `${service.nodeCpuCount} vCPU`
                    }
                />

                <ResourceItem
                    icon={<MemoryStick className="size-4" />}
                    label="RAM / Node"
                    value={formatServiceMemory(
                        service.nodeMemoryMb,
                    )}
                />

                <ResourceItem
                    icon={<HardDrive className="size-4" />}
                    label="Disk"
                    value={formatServiceDisk(
                        service.diskSpaceMb,
                    )}
                />

            </div>


            {/* Service information */}

            <div className="flex-1 space-y-3 p-4 text-sm">

                <InfoRow
                    label="Plan"
                    value={service.plan}
                />

                <InfoRow
                    label="Version"
                    value={service.serviceVersion}
                />

                <InfoRow
                    label="Nodes"
                    value={service.nodeCount}
                />

                <InfoRow
                    label="Organization"
                    value={service.organizationId}
                />

                <div className="flex items-center gap-2 text-muted-foreground">

                    <Cloud className="size-4 shrink-0" />

                    <span
                        className="truncate text-xs"
                        title={
                            service.cloudDescription ??
                            service.cloudName ??
                            undefined
                        }
                    >
                        {
                            service.cloudDescription ??
                            service.cloudName ??
                            "Unknown cloud"
                        }
                    </span>

                </div>

            </div>


            {/* Footer */}

            <div className="flex items-center justify-between gap-2 border-t bg-muted/20 px-4 py-3">

                <span className="text-xs text-muted-foreground">

                    {
                        service.detailsFetched
                            ? "Details available"
                            : "Partial information"
                    }

                </span>

                <Link
                    to={getServiceDetailsPath(service.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                    View Details

                    <ArrowUpRight className="size-3" />
                </Link>

            </div>

        </article>
    );
}


function ResourceItem({
    icon,
    label,
    value,
}: {
    icon: ReactNode;
    label: string;
    value: string;
}) {

    return (
        <div className="flex min-w-0 flex-col items-center gap-1 px-2 py-3">

            <div className="text-muted-foreground">
                {icon}
            </div>

            <span className="text-xs text-muted-foreground">
                {label}
            </span>

            <span className="text-center text-sm font-semibold">
                {value}
            </span>

        </div>
    );
}


function InfoRow({
    label,
    value,
}: {
    label: string;
    value?: string | number | null;
}) {

    return (
        <div className="flex items-center justify-between gap-3">

            <span className="shrink-0 text-muted-foreground">
                {label}
            </span>

            <span
                className="truncate font-medium"
                title={value == null ? undefined : String(value)}
            >
                {value ?? "—"}
            </span>

        </div>
    );
}