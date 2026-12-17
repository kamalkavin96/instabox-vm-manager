import {
    CircleCheck,
    CircleX,
    TriangleAlert,
    MinusCircle,
} from "lucide-react";

import AtlasBadge from "./AtlasBadge";

import type {
    AtlasSyncOutcome,
} from "../types/atlasSyncResult.types";

interface Props {

    outcome: AtlasSyncOutcome;
}

export default function AtlasSyncResultBadge({
    outcome,
}: Props) {

    switch (outcome) {

        case "SUCCESS":

            return (
                <AtlasBadge
                    tone="success"
                    icon={<CircleCheck className="size-3" />}
                >
                    Success
                </AtlasBadge>
            );

        case "PARTIAL_SUCCESS":

            return (
                <AtlasBadge
                    tone="warning"
                    icon={<TriangleAlert className="size-3" />}
                >
                    Partial Success
                </AtlasBadge>
            );

        case "FAILED":

            return (
                <AtlasBadge
                    tone="danger"
                    icon={<CircleX className="size-3" />}
                >
                    Failed
                </AtlasBadge>
            );

        case "NO_CHANGES":

            return (
                <AtlasBadge
                    tone="neutral"
                    icon={<MinusCircle className="size-3" />}
                >
                    No Changes
                </AtlasBadge>
            );
    }
}
