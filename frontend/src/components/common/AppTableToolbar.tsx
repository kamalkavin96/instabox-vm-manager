import type { ReactNode } from "react";
import { Search, RefreshCw, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";


interface AppTableToolbarProps {
    search?: string;
    onSearchChange?: (value: string) => void;
    searchPlaceholder?: string;
    filters?: ReactNode;
    actions?: ReactNode;
    onRefresh?: () => void;
    isRefreshing?: boolean;
    className?: string;
}


export function AppTableToolbar({
    search = "",
    onSearchChange,
    searchPlaceholder = "Search...",
    filters,
    actions,
    onRefresh,
    isRefreshing = false,
    className,
}: AppTableToolbarProps) {

    return (
        <div
            className={cn(
                "flex flex-wrap items-center justify-between gap-3",
                className,
            )}
        >
            <div className="flex flex-wrap items-center gap-2">
                {onSearchChange && (
                    <div className="relative w-full sm:w-64">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                        <Input
                            aria-label={searchPlaceholder}
                            value={search}
                            placeholder={searchPlaceholder}
                            onChange={(event) =>
                                onSearchChange(event.target.value)
                            }
                            className="pl-8 pr-8"
                        />

                        {search && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label="Clear search"
                                className="absolute right-1 top-1/2 size-6 -translate-y-1/2"
                                onClick={() => onSearchChange("")}
                            >
                                <X className="size-3.5" />
                            </Button>
                        )}
                    </div>
                )}

                {filters}
            </div>

            <div className="flex flex-wrap items-center gap-2">
                {onRefresh && (
                    <Button
                        type="button"
                        variant="outline"
                        disabled={isRefreshing}
                        onClick={onRefresh}
                    >
                        <RefreshCw
                            className={cn(
                                "size-4",
                                isRefreshing &&
                                    "animate-spin motion-reduce:animate-none",
                            )}
                        />

                        Refresh
                    </Button>
                )}

                {actions}
            </div>
        </div>
    );
}