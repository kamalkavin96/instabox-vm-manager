import {
    CheckCircle2,
    AlertCircle,
    AlertTriangle,
    Info,
    Circle,
    Loader2,
    type LucideIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";


export type AppStatusTone =
    | "success"
    | "error"
    | "warning"
    | "info"
    | "neutral"
    | "loading";


interface AppStatusConfig {
    className: string;
    icon: LucideIcon;
}


const STATUS_CONFIG: Record<AppStatusTone, AppStatusConfig> = {

    success: {
        className:
            "border-green-200 bg-green-50 text-green-700 dark:border-green-900 dark:bg-green-950/50 dark:text-green-400",
        icon: CheckCircle2,
    },

    error: {
        className:
            "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-400",
        icon: AlertCircle,
    },

    warning: {
        className:
            "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-400",
        icon: AlertTriangle,
    },

    info: {
        className:
            "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-400",
        icon: Info,
    },

    neutral: {
        className:
            "border-border bg-muted text-muted-foreground",
        icon: Circle,
    },

    loading: {
        className:
            "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-400",
        icon: Loader2,
    },

};


interface AppStatusBadgeProps {
    label: string;
    tone?: AppStatusTone;
    icon?: LucideIcon;
    showIcon?: boolean;
    className?: string;
}


export function AppStatusBadge({
    label,
    tone = "neutral",
    icon,
    showIcon = true,
    className,
}: Readonly<AppStatusBadgeProps>) {

    const config = STATUS_CONFIG[tone];

    const Icon = icon ?? config.icon;

    return (
        <Badge
            variant="outline"
            className={cn(
                "h-auto gap-1.5 rounded-md px-2 py-0.5 font-medium",
                config.className,
                className,
            )}
        >
            {showIcon && (
                <Icon
                    aria-hidden="true"
                    className={cn(
                        "size-3 shrink-0",
                        tone === "loading" &&
                            "animate-spin motion-reduce:animate-none",
                    )}
                />
            )}

            {label}
        </Badge>
    );

}