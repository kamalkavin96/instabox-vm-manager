import {
    CheckCircle2,
    Clock,
    Loader2,
    ShieldAlert,
    Timer,
    WifiOff,
    XCircle,
} from "lucide-react";

import type {
    LucideIcon,
} from "lucide-react";

import type {
    AtlasConnectionStatus,
} from "../types/atlas.enums";

import AtlasBadge from "./AtlasBadge";

import type {
    AtlasBadgeTone,
} from "./AtlasBadge";


const STATUS_CONFIG: Record<

    AtlasConnectionStatus,

    {
        label: string;
        tone: AtlasBadgeTone;
        icon: LucideIcon;
    }

> = {

    NOT_TESTED: {
        label: "Not Tested",
        tone: "neutral",
        icon: Clock,
    },

    TESTING: {
        label: "Testing",
        tone: "info",
        icon: Loader2,
    },

    CONNECTED: {
        label: "Last Test Passed",
        tone: "success",
        icon: CheckCircle2,
    },

    AUTHENTICATION_FAILED: {
        label: "Authentication Failed",
        tone: "danger",
        icon: ShieldAlert,
    },

    CONNECTION_TIMEOUT: {
        label: "Timeout",
        tone: "warning",
        icon: Timer,
    },

    NETWORK_ERROR: {
        label: "Network Error",
        tone: "danger",
        icon: WifiOff,
    },

    FAILED: {
        label: "Failed",
        tone: "danger",
        icon: XCircle,
    },

};


interface AtlasConnectionStatusBadgeProps {

    status?: AtlasConnectionStatus | null;

    className?: string;

}


export default function AtlasConnectionStatusBadge({

    status,

    className,

}: AtlasConnectionStatusBadgeProps) {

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
                        status === "TESTING"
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