import { Database } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import {
    getAivenService,
    type AivenServiceType,
} from "../constants/aiven.constants";

import {
    formatAivenStatus,
} from "../utils/aivenFormat.utils";


const SERVICE_TYPE_STYLES:
    Record<AivenServiceType, string> = {

    pg:
        "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-400",

    kafka:
        "border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-900 dark:bg-purple-950/50 dark:text-purple-400",

    opensearch:
        "border-cyan-200 bg-cyan-50 text-cyan-700 dark:border-cyan-900 dark:bg-cyan-950/50 dark:text-cyan-400",

    valkey:
        "border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-900 dark:bg-orange-950/50 dark:text-orange-400",

};


interface AivenServiceTypeBadgeProps {
    type?: string | null;
    showIcon?: boolean;
    className?: string;
}


export function AivenServiceTypeBadge({
    type,
    showIcon = true,
    className,
}: AivenServiceTypeBadgeProps) {

    const normalizedType =
        type?.trim().toLowerCase() ?? "";

    const service = getAivenService(normalizedType);

    const Icon = service?.icon ?? Database;

    const label = service?.label ??
        (
            normalizedType
                ? formatAivenStatus(normalizedType)
                : "Unknown"
        );

    const style = service
        ? SERVICE_TYPE_STYLES[service.type]
        : "border-border bg-muted text-muted-foreground";

    return (
        <Badge
            variant="outline"
            className={cn(
                "h-auto gap-1.5 rounded-md px-2 py-0.5 font-medium",
                style,
                className,
            )}
        >
            {showIcon && (
                <Icon
                    aria-hidden="true"
                    className="size-3 shrink-0"
                />
            )}

            {label}
        </Badge>
    );

}