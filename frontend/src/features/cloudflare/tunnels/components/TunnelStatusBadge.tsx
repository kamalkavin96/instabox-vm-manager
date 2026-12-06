import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import {
    formatTunnelStatus,
} from "../utils/tunnel.utils";

interface TunnelStatusBadgeProps {
    status?: string | null;
}

const statusStyles: Record<string, string> = {

    healthy:
        "border-green-500/20 bg-green-500/10 text-green-600 dark:text-green-400",

    degraded:
        "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400",

    down:
        "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400",

    inactive:
        "border-slate-500/20 bg-slate-500/10 text-slate-500",

};

export function TunnelStatusBadge({
    status,
}: TunnelStatusBadgeProps) {

    const normalized = status?.toLowerCase() ?? "";

    return (
        <Badge
            variant="outline"
            className={cn(
                "gap-1.5 font-medium",
                statusStyles[normalized]
                    ?? "bg-muted text-muted-foreground"
            )}
        >
            <span className="size-1.5 rounded-full bg-current" />

            {formatTunnelStatus(status)}

        </Badge>
    );
}