import type { ReactNode } from "react";

import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppDispatch } from "@/store/hooks";
import { setMobileSidebarOpen } from "@/store/slices/layoutSlice";
import { cn } from "@/lib/utils";

interface AppPageHeaderProps {
    title: string;
    subtitle?: string;
    description?: string;
    icon?: ReactNode;
    badge?: ReactNode;
    breadcrumb?: ReactNode;
    metadata?: ReactNode;
    actions?: ReactNode;
    children?: ReactNode;
    className?: string;
    bordered?: boolean;
}

export default function AppPageHeader({
    title,
    subtitle,
    description,
    icon,
    badge,
    breadcrumb,
    metadata,
    actions,
    children,
    className,
    bordered = true,
}: Readonly<AppPageHeaderProps>) {

    const dispatch = useAppDispatch();

    return (
        <header
            className={cn(
                "mb-5 space-y-3 pb-4",
                bordered && "border-b border-border",
                className
            )}
        >
            {/* Breadcrumb and mobile navigation */}
            <div
                className={cn(
                    "flex items-center gap-2",
                    !breadcrumb && "md:hidden"
                )}
            >
                <Button
                    variant="ghost"
                    size="icon"
                    className="md:hidden"
                    aria-label="Open navigation"
                    onClick={() =>
                        dispatch(setMobileSidebarOpen(true))
                    }
                >
                    <Menu size={20} />
                </Button>

                {breadcrumb && (
                    <div className="text-xs text-muted-foreground">
                        {breadcrumb}
                    </div>
                )}
            </div>

            {/* Main header */}
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

                {/* Left and metadata sections */}
                <div className="flex min-w-0 flex-1 flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">

                    {/* Title section */}
                    <div className="min-w-0 space-y-1">

                        <div className="flex flex-wrap items-center gap-2">

                            {icon && (
                                <span className="shrink-0 text-muted-foreground">
                                    {icon}
                                </span>
                            )}

                            <h1 className="text-2xl font-semibold tracking-tight">
                                {title}
                            </h1>

                            {badge}

                        </div>

                        {subtitle && (
                            <p className="text-sm text-muted-foreground">
                                {subtitle}
                            </p>
                        )}

                        {description && (
                            <p className="text-sm text-muted-foreground">
                                {description}
                            </p>
                        )}

                    </div>

                    {/* Metadata section */}
                    {metadata && (
                        <div className="flex min-w-0 flex-wrap items-center gap-3 text-xs text-muted-foreground sm:border-l sm:border-border sm:pl-6">
                            {metadata}
                        </div>
                    )}

                </div>

                {/* Right action section */}
                {actions && (
                    <div className="flex shrink-0 flex-wrap items-center gap-2 lg:justify-end">
                        {actions}
                    </div>
                )}

            </div>

            {/* Additional header content */}
            {children && (
                <div className="pt-2">
                    {children}
                </div>
            )}

        </header>
    );
}