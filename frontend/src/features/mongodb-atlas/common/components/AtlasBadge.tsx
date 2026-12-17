import type {
    ReactNode,
} from "react";

import {
    Badge,
} from "@/components/ui/badge";

import {
    cn,
} from "@/lib/utils";


export type AtlasBadgeTone =
    | "success"
    | "warning"
    | "danger"
    | "info"
    | "purple"
    | "orange"
    | "neutral";


const TONE_CLASSES: Record<AtlasBadgeTone, string> = {

    success:
        "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",

    warning:
        "border-yellow-500/20 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",

    danger:
        "border-red-500/20 bg-red-500/10 text-red-700 dark:text-red-400",

    info:
        "border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-400",

    purple:
        "border-purple-500/20 bg-purple-500/10 text-purple-700 dark:text-purple-400",

    orange:
        "border-orange-500/20 bg-orange-500/10 text-orange-700 dark:text-orange-400",

    neutral:
        "border-border bg-muted text-muted-foreground",

};


interface AtlasBadgeProps {

    children: ReactNode;

    tone?: AtlasBadgeTone;

    icon?: ReactNode;

    className?: string;

}


export default function AtlasBadge({

    children,

    tone = "neutral",

    icon,

    className,

}: AtlasBadgeProps) {

    return (

        <Badge

            variant="outline"

            className={cn(

                "inline-flex items-center gap-1 whitespace-nowrap font-medium",

                TONE_CLASSES[tone],

                className,

            )}

        >

            {icon}

            {children}

        </Badge>

    );

}