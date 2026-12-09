import type { LucideIcon } from "lucide-react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";

import { cn } from "@/lib/utils";

interface FileManagerButtonProps {
    icon: LucideIcon;
    label: string;
    tooltip?: string;
    shortcut?: string;
    disabled?: boolean;
    loading?: boolean;
    active?: boolean;
    destructive?: boolean;
    iconOnly?: boolean;
    className?: string;
    onClick?: () => void;
}

export default function FileManagerButton({
    icon: Icon,
    label,
    tooltip,
    shortcut,
    disabled = false,
    loading = false,
    active = false,
    destructive = false,
    iconOnly = false,
    className,
    onClick,
}: FileManagerButtonProps) {

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <span className="inline-flex">
                    <Button
                        type="button"
                        variant={active ? "secondary" : "ghost"}
                        size="sm"
                        disabled={disabled || loading}
                        onClick={onClick}
                        aria-label={label}
                        aria-pressed={active || undefined}
                        className={cn(
                            "h-8 gap-1.5 rounded-md px-2",
                            "text-xs font-medium",
                            iconOnly && "w-8 px-0",
                            destructive &&
                                "text-destructive hover:bg-destructive/10 hover:text-destructive",
                            active &&
                                "bg-primary/10 text-primary",
                            className
                        )}
                    >
                        {loading ? (
                            <Loader2 className="size-4 animate-spin" />
                        ) : (
                            <Icon className="size-4 shrink-0" />
                        )}

                        {!iconOnly && (
                            <span className="whitespace-nowrap">
                                {label}
                            </span>
                        )}
                    </Button>
                </span>
            </TooltipTrigger>

            <TooltipContent
                side="bottom"
                className="flex items-center gap-2"
            >
                <span>{tooltip || label}</span>

                {shortcut && (
                    <kbd className="rounded border px-1 text-[10px]">
                        {shortcut}
                    </kbd>
                )}
            </TooltipContent>
        </Tooltip>
    );
}