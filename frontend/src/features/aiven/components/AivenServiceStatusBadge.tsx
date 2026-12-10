import {
    AppStatusBadge,
    type AppStatusTone,
} from "@/components/common/AppStatusBadge";

import {
    formatAivenStatus,
} from "../utils/aivenFormat.utils";


interface ServiceStatusConfig {
    label: string;
    tone: AppStatusTone;
}


const SERVICE_STATUS_CONFIG:
    Readonly<Partial<Record<string, ServiceStatusConfig>>> = {

    RUNNING: {
        label: "Running",
        tone: "success",
    },

    POWERED_OFF: {
        label: "Powered Off",
        tone: "neutral",
    },

    STOPPED: {
        label: "Stopped",
        tone: "neutral",
    },

    REBUILDING: {
        label: "Rebuilding",
        tone: "loading",
    },

    REBALANCING: {
        label: "Rebalancing",
        tone: "loading",
    },

    STARTING: {
        label: "Starting",
        tone: "loading",
    },

    STOPPING: {
        label: "Stopping",
        tone: "loading",
    },

    CREATING: {
        label: "Creating",
        tone: "loading",
    },

    UPDATING: {
        label: "Updating",
        tone: "loading",
    },

    DELETING: {
        label: "Deleting",
        tone: "loading",
    },

    PENDING: {
        label: "Pending",
        tone: "warning",
    },

    DEGRADED: {
        label: "Degraded",
        tone: "warning",
    },

    MAINTENANCE: {
        label: "Maintenance",
        tone: "warning",
    },

    ERROR: {
        label: "Error",
        tone: "error",
    },

    FAILED: {
        label: "Failed",
        tone: "error",
    },

    UNAVAILABLE: {
        label: "Unavailable",
        tone: "error",
    },

    DELETED: {
        label: "Deleted",
        tone: "neutral",
    },

    UNKNOWN: {
        label: "Unknown",
        tone: "neutral",
    },

};


interface AivenServiceStatusBadgeProps {
    status?: string | null;
    showIcon?: boolean;
    className?: string;
}


export function AivenServiceStatusBadge({
    status,
    showIcon = true,
    className,
}: AivenServiceStatusBadgeProps) {

    const normalizedStatus =
        status?.trim()
            .toUpperCase()
            .replace(/[\s-]+/g, "_") || "UNKNOWN";

    const config = Object.hasOwn(
        SERVICE_STATUS_CONFIG,
        normalizedStatus,
    )
        ? SERVICE_STATUS_CONFIG[normalizedStatus]
        : undefined;

    return (
        <AppStatusBadge
            label={
                config?.label ??
                formatAivenStatus(normalizedStatus)
            }
            tone={config?.tone ?? "neutral"}
            showIcon={showIcon}
            className={className}
        />
    );

}