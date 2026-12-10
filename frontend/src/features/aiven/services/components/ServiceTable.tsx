import type { ReactNode } from "react";

import { Link } from "react-router-dom";

import { ShieldCheck } from "lucide-react";

import {
    AppDataTable,
    type AppTableColumn,
} from "@/components/common/AppDataTable";

import {
    AivenServiceStatusBadge,
} from "../../components/AivenServiceStatusBadge";

import {
    AivenServiceTypeBadge,
} from "../../components/AivenServiceTypeBadge";

import {
    useAppSelector,
} from "@/store/hooks";

import {
    selectAivenDisplayTimeZone,
} from "../../store/aiven.selectors";

import {
    formatAivenDateTime,
} from "../../utils/aivenFormat.utils";

import {
    getServiceDetailsPath,
    formatServiceMemory,
    formatServiceDisk,
} from "../utils/aivenService.utils";

import {
    projectDetailsPath,
} from "../../projects/components/ProjectTable";

import type {
    AivenService,
} from "../types/aivenService.types";

import type {
    AivenNormalizedError,
} from "../../types/aiven.error.types";


interface ServiceTableProps {

    services: readonly AivenService[];

    isLoading?: boolean;

    isFetching?: boolean;

    error?: AivenNormalizedError | null;

    onRetry?: () => void;

    renderActions?: (
        service: AivenService,
    ) => ReactNode;
}


export function ServiceTable({
    services,
    isLoading,
    isFetching,
    error,
    onRetry,
    renderActions,
}: ServiceTableProps) {

    const timeZone = useAppSelector(
        selectAivenDisplayTimeZone,
    );


    const columns: AppTableColumn<AivenService>[] = [

        {
            id: "serviceName",
            header: "Service Name",
            cell: (service) => (

                <div className="flex items-center gap-2">

                    <Link
                        to={getServiceDetailsPath(service.id)}
                        className="font-medium text-primary hover:underline"
                    >
                        {service.serviceName}
                    </Link>

                    {service.terminationProtection === true && (

                        <span title="Termination protection enabled">

                            <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400" />

                        </span>

                    )}

                </div>

            ),
        },

        {
            id: "serviceType",
            header: "Type",
            cell: (service) => (

                <AivenServiceTypeBadge
                    type={service.serviceType}
                />

            ),
        },

        {
            id: "state",
            header: "State",
            cell: (service) => (

                <AivenServiceStatusBadge
                    status={service.state}
                />

            ),
        },

        {
            id: "project",
            header: "Project",
            cell: (service) => (

                <Link
                    to={projectDetailsPath(
                        service.organizationId,
                        service.projectId,
                    )}
                    className="text-primary hover:underline"
                >
                    {service.projectId}
                </Link>

            ),
        },

        {
            id: "plan",
            header: "Plan",
            cell: (service) =>
                service.plan ?? "—",
        },

        {
            id: "version",
            header: "Version",
            cell: (service) =>
                service.serviceVersion ?? "—",
        },

        {
            id: "nodes",
            header: "Nodes",
            align: "center",
            cell: (service) =>
                service.nodeCount ?? "—",
        },

        {
            id: "cpu",
            header: "CPU / Node",
            cell: (service) =>

                service.nodeCpuCount == null

                    ? "—"

                    : `${service.nodeCpuCount} vCPU`,
        },

        {
            id: "memory",
            header: "RAM / Node",
            cell: (service) =>
                formatServiceMemory(
                    service.nodeMemoryMb,
                ),
        },

        {
            id: "disk",
            header: "Disk",
            cell: (service) =>
                formatServiceDisk(
                    service.diskSpaceMb,
                ),
        },

        {
            id: "cloud",
            header: "Cloud",
            cell: (service) => (

                <span
                    className="block max-w-48 truncate"
                    title={
                        service.cloudDescription ??
                        service.cloudName ??
                        undefined
                    }
                >
                    {
                        service.cloudDescription ??
                        service.cloudName ??
                        "—"
                    }
                </span>

            ),
        },

        {
            id: "synced",
            header: "Last Synced",
            cell: (service) =>
                formatAivenDateTime(
                    service.syncedAt,
                    timeZone,
                ),
        },

    ];


    return (
        <AppDataTable
            data={services}
            columns={columns}
            getRowId={(service) => service.id}
            isLoading={isLoading}
            isFetching={isFetching}
            error={error}
            onRetry={onRetry}
            rowActions={renderActions}
            emptyTitle="No services found"
            emptyDescription="Synchronize services or change your filters."
        />
    );
}