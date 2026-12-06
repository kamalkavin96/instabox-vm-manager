import {
    CheckCircle2,
    XCircle,
    CircleHelp,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";

interface AccountStatusBadgeProps {
    enabled: boolean | null | undefined;
    enabledLabel?: string;
    disabledLabel?: string;
}

export function AccountStatusBadge({
    enabled,
    enabledLabel = "Enabled",
    disabledLabel = "Disabled",
}: AccountStatusBadgeProps) {

    if (enabled === null || enabled === undefined) {
        return (
            <Badge variant="outline" className="gap-1">
                <CircleHelp className="size-3" />
                Unknown
            </Badge>
        );
    }

    if (enabled) {
        return (
            <Badge
                variant="outline"
                className="gap-1 border-emerald-500/30
                           bg-emerald-500/10 text-emerald-600
                           dark:text-emerald-400"
            >
                <CheckCircle2 className="size-3" />

                {enabledLabel}
            </Badge>
        );
    }

    return (
        <Badge
            variant="outline"
            className="gap-1 border-red-500/30
                       bg-red-500/10 text-red-600
                       dark:text-red-400"
        >
            <XCircle className="size-3" />

            {disabledLabel}
        </Badge>
    );
}