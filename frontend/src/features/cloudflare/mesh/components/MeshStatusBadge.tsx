import { Badge } from "@/components/ui/badge";

import { cn } from "@/lib/utils";

const statusConfig: Record<
    string,
    {
        label: string;
        color: string;
        dot: string;
    }
> = {

    healthy: {

        label: "Online",

        color: "bg-green-500/10 text-green-600 border-green-500/20",

        dot: "bg-green-500",

    },

    degraded: {

        label: "Degraded",

        color: "bg-amber-500/10 text-amber-600 border-amber-500/20",

        dot: "bg-amber-500",

    },

    inactive: {

        label: "Inactive",

        color: "bg-muted text-muted-foreground",

        dot: "bg-gray-400",

    },

    down: {

        label: "Offline",

        color: "bg-red-500/10 text-red-600 border-red-500/20",

        dot: "bg-red-500",

    },

};

export function MeshStatusBadge({

    status,

}: {

    status?: string | null;

}) {

    const config = statusConfig[status ?? ""] ?? {

        label: status ?? "Unknown",

        color: "bg-muted text-muted-foreground",

        dot: "bg-gray-400",

    };

    return (

        <Badge
            variant="outline"
            className={cn("gap-1.5", config.color)}
        >

            <span
                className={cn(
                    "size-2 rounded-full",
                    config.dot
                )}
            />

            {config.label}

        </Badge>

    );
}