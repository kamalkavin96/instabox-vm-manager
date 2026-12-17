import type {
    AtlasResourceStatus,
} from "../types/atlas.enums";

import AtlasBadge from "./AtlasBadge";

import type {
    AtlasBadgeTone,
} from "./AtlasBadge";


const STATUS_CONFIG: Record<

    AtlasResourceStatus,

    {
        label: string;
        tone: AtlasBadgeTone;
    }

> = {

    ACTIVE: {
        label: "Active",
        tone: "success",
    },

    UNAVAILABLE: {
        label: "Unavailable",
        tone: "danger",
    },

    UNKNOWN: {
        label: "Unknown",
        tone: "neutral",
    },

};


interface AtlasResourceStatusBadgeProps {

    status?: AtlasResourceStatus | null;

    className?: string;

}


export default function AtlasResourceStatusBadge({

    status,

    className,

}: AtlasResourceStatusBadgeProps) {

    const config = status
        ? STATUS_CONFIG[status] ?? STATUS_CONFIG.UNKNOWN
        : STATUS_CONFIG.UNKNOWN;

    return (

        <AtlasBadge

            tone={config.tone}

            className={className}

            icon={

                <span className="size-1.5 rounded-full bg-current" />

            }

        >

            {config.label}

        </AtlasBadge>

    );

}