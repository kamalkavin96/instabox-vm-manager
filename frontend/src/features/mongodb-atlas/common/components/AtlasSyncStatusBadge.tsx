import {
    CheckCircle2,
    Clock,
    Loader2,
    AlertTriangle,
    XCircle,
} from "lucide-react";

import type {
    LucideIcon,
} from "lucide-react";

import type {
    AtlasSyncStatus,
} from "../types/atlas.enums";

import AtlasBadge from "./AtlasBadge";

import type {
    AtlasBadgeTone,
} from "./AtlasBadge";


const STATUS_CONFIG: Record<

    AtlasSyncStatus,

    {
        label: string;
        tone: AtlasBadgeTone;
        icon: LucideIcon;
    }

> = {

    PENDING: {
        label: "Pending",
        tone: "neutral",
        icon: Clock,
    },

    SYNCING: {
        label: "Syncing",
        tone: "info",
        icon: Loader2,
    },

    SUCCESS: {
        label: "Synced",
        tone: "success",
        icon: CheckCircle2,
    },

    PARTIAL_SUCCESS: {
        label: "Partially Synced",
        tone: "warning",
        icon: AlertTriangle,
    },

    FAILED: {
        label: "Failed",
        tone: "danger",
        icon: XCircle,
    },

};


interface AtlasSyncStatusBadgeProps {

    status?: AtlasSyncStatus | null;

    className?: string;

}


export default function AtlasSyncStatusBadge({

    status,

    className,

}: AtlasSyncStatusBadgeProps) {

    const config = status
        ? STATUS_CONFIG[status]
        : undefined;

    if (!config) {

        return <AtlasBadge>Unknown</AtlasBadge>;
    }

    const Icon = config.icon;

    return (

        <AtlasBadge

            tone={config.tone}

            className={className}

            icon={

                <Icon

                    className={
                        status === "SYNCING"
                            ? "size-3 animate-spin"
                            : "size-3"
                    }

                />

            }

        >

            {config.label}

        </AtlasBadge>

    );

}