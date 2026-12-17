import {
    Cloud,
} from "lucide-react";

import AtlasBadge from "./AtlasBadge";

import type {
    AtlasBadgeTone,
} from "./AtlasBadge";


const PROVIDER_CONFIG: Record<

    string,

    {
        label: string;
        tone: AtlasBadgeTone;
    }

> = {

    AWS: {
        label: "AWS",
        tone: "orange",
    },

    GCP: {
        label: "Google Cloud",
        tone: "success",
    },

    AZURE: {
        label: "Azure",
        tone: "info",
    },

};


interface AtlasProviderBadgeProps {

    provider?: string | null;

    className?: string;

}


export default function AtlasProviderBadge({

    provider,

    className,

}: AtlasProviderBadgeProps) {

    const normalized = provider
        ?.trim()
        .toUpperCase();

    const config = normalized

        ? PROVIDER_CONFIG[normalized]

        : undefined;


    return (

        <AtlasBadge

            tone={config?.tone ?? "neutral"}

            className={className}

            icon={<Cloud className="size-3" />}

        >

            {config?.label ?? (provider?.trim() || "Unknown")}

        </AtlasBadge>

    );

}