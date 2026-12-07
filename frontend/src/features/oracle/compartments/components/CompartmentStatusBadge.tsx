import { Badge } from "@/components/ui/badge";

const STATUS_COLORS: Record<string, string> = {

    ACTIVE:
        "border-emerald-500/30 bg-emerald-500/10 text-emerald-600",

    CREATING:
        "border-blue-500/30 bg-blue-500/10 text-blue-600",

    UPDATING:
        "border-blue-500/30 bg-blue-500/10 text-blue-600",

    DELETING:
        "border-amber-500/30 bg-amber-500/10 text-amber-600",

    DELETED:
        "border-red-500/30 bg-red-500/10 text-red-600",

    INACTIVE:
        "border-slate-500/30 bg-slate-500/10 text-slate-600",
};

export default function CompartmentStatusBadge({
    status,
}: {
    status: string | null;
}) {

    const value = status?.toUpperCase() ?? "UNKNOWN";

    return (
        <Badge
            variant="outline"
            className={STATUS_COLORS[value] ?? ""}
        >
            {value}
        </Badge>
    );
}