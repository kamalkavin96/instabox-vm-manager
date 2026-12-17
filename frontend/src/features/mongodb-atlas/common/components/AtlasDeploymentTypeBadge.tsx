import {
    Database,
    Layers,
    Server,
} from "lucide-react";

import type {
    LucideIcon,
} from "lucide-react";

import type {
    AtlasDeploymentType,
} from "../types/atlas.enums";

import AtlasBadge from "./AtlasBadge";

import type {
    AtlasBadgeTone,
} from "./AtlasBadge";


const DEPLOYMENT_CONFIG: Record<

    AtlasDeploymentType,

    {
        label: string;
        tone: AtlasBadgeTone;
        icon: LucideIcon;
    }

> = {

    FREE: {
        label: "Free",
        tone: "success",
        icon: Database,
    },

    FLEX: {
        label: "Flex",
        tone: "info",
        icon: Layers,
    },

    DEDICATED: {
        label: "Dedicated",
        tone: "purple",
        icon: Server,
    },

    UNKNOWN: {
        label: "Unknown",
        tone: "neutral",
        icon: Database,
    },

};


interface AtlasDeploymentTypeBadgeProps {

    deploymentType?: AtlasDeploymentType | null;

    className?: string;

}


export default function AtlasDeploymentTypeBadge({

    deploymentType,

    className,

}: AtlasDeploymentTypeBadgeProps) {

    const config = deploymentType

        ? DEPLOYMENT_CONFIG[deploymentType]
            ?? DEPLOYMENT_CONFIG.UNKNOWN

        : DEPLOYMENT_CONFIG.UNKNOWN;

    const Icon = config.icon;

    return (

        <AtlasBadge

            tone={config.tone}

            className={className}

            icon={<Icon className="size-3" />}

        >

            {config.label}

        </AtlasBadge>

    );

}