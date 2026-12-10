import type { ReactNode } from "react";

import {
    Inbox,
    type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

interface AppEmptyStateProps {
    title?: string;
    description?: string;
    icon?: LucideIcon;
    actions?: ReactNode;
    className?: string;
    compact?: boolean;
    bordered?: boolean;
}

export function AppEmptyState({
    title = "No data available",
    description,
    icon: Icon = Inbox,
    actions,
    className,
    compact = false,
    bordered = false,
}: AppEmptyStateProps) {

    return (
        <div
            className={cn(
                "flex flex-col items-center justify-center gap-4 text-center",
                compact ? "min-h-32 p-4" : "min-h-64 p-8",
                bordered && "rounded-lg border border-dashed",
                className,
            )}
        >
            <div className="flex size-12 items-center justify-center rounded-full bg-muted">
                <Icon
                    aria-hidden="true"
                    className="size-6 text-muted-foreground"
                />
            </div>

            <div className="max-w-md space-y-1">
                <h3 className="text-sm font-semibold">
                    {title}
                </h3>

                {description && (
                    <p className="text-sm text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>

            {actions && (
                <div className="flex flex-wrap items-center justify-center gap-2">
                    {actions}
                </div>
            )}
        </div>
    );
}