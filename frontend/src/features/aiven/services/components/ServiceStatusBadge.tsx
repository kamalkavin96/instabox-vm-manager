const STATUS_COLORS: Record<string, string> = {

    RUNNING:
        "bg-green-500/10 text-green-700 dark:text-green-400",

    REBUILDING:
        "bg-blue-500/10 text-blue-700 dark:text-blue-400",

    REBALANCING:
        "bg-blue-500/10 text-blue-700 dark:text-blue-400",

    MAINTENANCE:
        "bg-amber-500/10 text-amber-700 dark:text-amber-400",

    POWEROFF:
        "bg-muted text-muted-foreground",

    ERROR:
        "bg-red-500/10 text-red-700 dark:text-red-400",
};


export function ServiceStatusBadge({
    state,
}: {
    state?: string | null;
}) {

    const normalized = state?.trim().toUpperCase() || "UNKNOWN";

    return (
        <span className={`
            inline-flex items-center gap-1.5
            rounded px-2 py-0.5
            text-[11px] font-semibold uppercase
            ${STATUS_COLORS[normalized]
                || "bg-muted text-muted-foreground"}
        `}>

            <span className="size-1.5 rounded-full bg-current" />

            {normalized}

        </span>
    );
}