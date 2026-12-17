import type {
    AtlasAccountStatus,
} from "../types/atlas.enums";

import AtlasBadge from "./AtlasBadge";

import type {
    AtlasBadgeTone,
} from "./AtlasBadge";


const STATUS_CONFIG: Record<

    AtlasAccountStatus,

    {
        label: string;
        tone: AtlasBadgeTone;
    }

> = {

    PENDING: {
        label: "Pending",
        tone: "neutral",
    },

    ACTIVE: {
        label: "Active",
        tone: "success",
    },

    INVALID_CREDENTIALS: {
        label: "Invalid Credentials",
        tone: "danger",
    },

    ACCESS_DENIED: {
        label: "Access Denied",
        tone: "danger",
    },

    DISABLED: {
        label: "Disabled",
        tone: "neutral",
    },

    ERROR: {
        label: "Error",
        tone: "danger",
    },

};


interface AtlasAccountStatusBadgeProps {

    status?: AtlasAccountStatus | null;

    enabled?: boolean;

    className?: string;

}


export default function AtlasAccountStatusBadge({

    status,

    enabled = true,

    className,

}: AtlasAccountStatusBadgeProps) {

    const config = !enabled

        ? STATUS_CONFIG.DISABLED

        : status

            ? STATUS_CONFIG[status]

            : undefined;


    return (

        <AtlasBadge

            tone={config?.tone ?? "neutral"}

            className={className}

            icon={

                <span className="size-1.5 rounded-full bg-current" />

            }

        >

            {config?.label ?? "Unknown"}

        </AtlasBadge>

    );

}