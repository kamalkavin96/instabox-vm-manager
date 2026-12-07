import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { formatZoneStatus } from "../utils/zone.utils";

interface ZoneStatusBadgeProps {
    status?: string | null;
    paused?: boolean | null;
}

const statusStyles: Record<string, string> = {

    active:
        "border-green-500/20 bg-green-500/10 text-green-600 dark:text-green-400",

    pending:
        "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400",

    initializing:
        "border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400",

    moved:
        "border-purple-500/20 bg-purple-500/10 text-purple-600",

    deleted:
        "border-red-500/20 bg-red-500/10 text-red-600",

    deactivated:
        "border-slate-500/20 bg-slate-500/10 text-slate-500",

};

export function ZoneStatusBadge({
    status,
    paused,
}: ZoneStatusBadgeProps) {

    return (
        <div className="flex flex-wrap items-center gap-1.5">

            <Badge
                variant="outline"
                className={cn(
                    "gap-1.5 font-medium",
                    statusStyles[status?.toLowerCase() ?? ""]
                        ?? "bg-muted text-muted-foreground"
                )}
            >

                <span className="size-1.5 rounded-full bg-current" />

                {formatZoneStatus(status)}

            </Badge>

            {paused && (

                <Badge
                    variant="outline"
                    className="border-amber-500/20 bg-amber-500/10 text-amber-600"
                >
                    Paused
                </Badge>

            )}

        </div>
    );
}