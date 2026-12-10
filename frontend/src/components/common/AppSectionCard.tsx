import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";


interface AppSectionCardProps {
    title: string;
    description?: string;
    icon?: LucideIcon;
    actions?: ReactNode;
    children: ReactNode;
    footer?: ReactNode;
    className?: string;
    contentClassName?: string;
}


export function AppSectionCard({
    title,
    description,
    icon: Icon,
    actions,
    children,
    footer,
    className,
    contentClassName,
}: AppSectionCardProps) {

    return (
        <section
            className={cn(
                "min-w-0 overflow-hidden rounded-lg border bg-card text-card-foreground",
                className,
            )}
        >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b px-4 py-3">
                <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                        {Icon && (
                            <Icon className="size-4 text-muted-foreground" />
                        )}

                        <h3 className="text-sm font-semibold">
                            {title}
                        </h3>
                    </div>

                    {description && (
                        <p className="text-xs text-muted-foreground">
                            {description}
                        </p>
                    )}
                </div>

                {actions && (
                    <div className="flex flex-wrap items-center gap-2">
                        {actions}
                    </div>
                )}
            </div>

            <div className={cn("p-4", contentClassName)}>
                {children}
            </div>

            {footer && (
                <div className="border-t bg-muted/20 px-4 py-3">
                    {footer}
                </div>
            )}
        </section>
    );
}