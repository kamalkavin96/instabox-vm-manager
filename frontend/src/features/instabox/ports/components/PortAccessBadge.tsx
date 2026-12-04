import {
    Globe,
    LockKeyhole,
    CircleHelp,
} from "lucide-react";

import { cn } from "@/lib/utils";

interface Props {
    access?: string | null;
}

export default function PortAccessBadge({
    access,
}: Readonly<Props>) {
    const normalized = access?.trim().toLowerCase();

    const isPublic = normalized === "public";
    const isPrivate = normalized === "private";

    const Icon = isPublic
        ? Globe
        : isPrivate
            ? LockKeyhole
            : CircleHelp;

    return (
        <span className={cn(
            "inline-flex items-center gap-1.5 whitespace-nowrap",
            "rounded-sm px-2 py-1 text-[10px] font-semibold uppercase",

            isPublic &&
                "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",

            isPrivate &&
                "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",

            !isPublic && !isPrivate &&
                "bg-muted text-muted-foreground"
        )}>
            <Icon className="size-3" />
            {access || "Unknown"}
        </span>
    );
}