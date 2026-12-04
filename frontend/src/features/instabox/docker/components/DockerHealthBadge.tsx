import {
    HeartPulse,
    CircleAlert,
    Clock3,
    Minus,
} from "lucide-react";

import { cn } from "@/lib/utils";

interface Props {
    healthStatus?: string | null;
}

export default function DockerHealthBadge({
    healthStatus,
}: Readonly<Props>) {

    const status = healthStatus?.toLowerCase();

    const healthy = status === "healthy";
    const unhealthy = status === "unhealthy";
    const starting = status === "starting";

    const Icon = healthy
        ? HeartPulse
        : unhealthy
            ? CircleAlert
            : starting
                ? Clock3
                : Minus;

    return (
        <span className={cn(

            "inline-flex items-center gap-1.5",
            "whitespace-nowrap text-xs font-medium",

            healthy &&
                "text-emerald-600 dark:text-emerald-400",

            unhealthy &&
                "text-destructive",

            starting &&
                "text-amber-600 dark:text-amber-400",

            !healthy && !unhealthy && !starting &&
                "text-muted-foreground"

        )}>

            <Icon className="size-3.5" />

            {healthy
                ? "Healthy"
                : unhealthy
                    ? "Unhealthy"
                    : starting
                        ? "Starting"
                        : healthStatus || "Not available"
            }

        </span>
    );
}