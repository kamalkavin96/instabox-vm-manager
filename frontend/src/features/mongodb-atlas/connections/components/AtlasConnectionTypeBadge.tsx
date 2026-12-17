import {
    Cloud,
    Link2,
    Server,
    CircleHelp,
} from "lucide-react";

import AtlasBadge from "../../common/components/AtlasBadge";

import type {
    AtlasConnectionType,
} from "../../common/types/atlas.enums";

interface AtlasConnectionTypeBadgeProps {
    connectionType?: AtlasConnectionType | null;
    className?: string;
}

export default function AtlasConnectionTypeBadge({
    connectionType,
    className = "",
}: AtlasConnectionTypeBadgeProps) {

    switch (connectionType) {

        case "ATLAS_SRV":

            return (
                <AtlasBadge
                    tone="success"
                    icon={<Cloud className="size-3" />}
                    className={className}
                >
                    Atlas SRV
                </AtlasBadge>
            );

        case "CUSTOM_URI":

            return (
                <AtlasBadge
                    tone="info"
                    icon={<Link2 className="size-3" />}
                    className={className}
                >
                    Custom URI
                </AtlasBadge>
            );

        case "HOST_PORT":

            return (
                <AtlasBadge
                    tone="purple"
                    icon={<Server className="size-3" />}
                    className={className}
                >
                    Host & Port
                </AtlasBadge>
            );

        default:

            return (
                <AtlasBadge
                    tone="neutral"
                    icon={<CircleHelp className="size-3" />}
                    className={className}
                >
                    Unknown
                </AtlasBadge>
            );
    }
}
