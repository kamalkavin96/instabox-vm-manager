import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface AppLoadingStateProps {
    title?: string;
    description?: string;
    className?: string;
    compact?: boolean;
}

export function AppLoadingState({
    title = "Loading...",
    description,
    className,
    compact = false,
}: AppLoadingStateProps) {

    return (
        <div
            role="status"
            aria-live="polite"
            className={cn(
                "flex flex-col items-center justify-center gap-3 text-center",
                compact ? "min-h-24 p-4" : "min-h-64 p-8",
                className,
            )}
        >
            <Loader2
                aria-hidden="true"
                className="size-7 animate-spin text-primary motion-reduce:animate-none"
            />

            <div className="space-y-1">
                <p className="text-sm font-medium">
                    {title}
                </p>

                {description && (
                    <p className="text-sm text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>
        </div>
    );
}