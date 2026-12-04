import { cn } from "@/lib/utils";

interface MachineStatusBadgeProps {
    state?: string | null;
    className?: string;
}

const STATUS_STYLES = {

    success: `
        bg-emerald-50 text-emerald-700
        dark:bg-emerald-950/50
        dark:text-emerald-300
    `,

    danger: `
        bg-red-50 text-red-700
        dark:bg-red-950/50
        dark:text-red-300
    `,

    warning: `
        bg-amber-50 text-amber-700
        dark:bg-amber-950/50
        dark:text-amber-300
    `,

    info: `
        bg-blue-50 text-blue-700
        dark:bg-blue-950/50
        dark:text-blue-300
    `,

    neutral: `
        bg-muted text-muted-foreground
    `,

} as const;

function getStatusStyle(state: string): string {

    switch (state.trim().toLowerCase()) {

        case "running":
        case "ready":
        case "active":
            return STATUS_STYLES.success;

        case "stopped":
        case "failed":
        case "error":
        case "oom":
            return STATUS_STYLES.danger;

        case "suspended":
        case "paused":
            return STATUS_STYLES.warning;

        case "starting":
        case "stopping":
        case "resuming":
        case "creating":
        case "suspending":
        case "pending":
            return STATUS_STYLES.info;

        default:
            return STATUS_STYLES.neutral;
    }
}

export default function MachineStatusBadge({
    state,
    className,
}: Readonly<MachineStatusBadgeProps>) {

    const status = state?.trim() || "Unknown";

    return (
        <span
            className={cn(
                "inline-flex items-center gap-1.5",
                "rounded-sm px-2 py-1",
                "text-[11px] font-semibold",
                "uppercase whitespace-nowrap",
                getStatusStyle(status),
                className
            )}
        >

            <span className="
                size-1.5 shrink-0
                rounded-full bg-current
            " />

            {status}

        </span>
    );
}