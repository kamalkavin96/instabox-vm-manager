import { Badge } from "@/components/ui/badge";

interface Props {
    status?: string | null;
}

export default function HeatWaveStatusBadge({
    status,
}: Props) {

    const state = status?.toUpperCase() ?? "UNKNOWN";

    const colors: Record<string, string> = {

        ACTIVE:
            "border-emerald-500/30 bg-emerald-500/10 text-emerald-600",

        INACTIVE:
            "border-slate-500/30 bg-slate-500/10 text-slate-500",

        CREATING:
            "border-blue-500/30 bg-blue-500/10 text-blue-600",

        UPDATING:
            "border-blue-500/30 bg-blue-500/10 text-blue-600",

        DELETING:
            "border-amber-500/30 bg-amber-500/10 text-amber-600",

        DELETED:
            "border-red-500/30 bg-red-500/10 text-red-600",

        FAILED:
            "border-red-500/30 bg-red-500/10 text-red-600",
    };

    return (
        <Badge
            variant="outline"
            className={colors[state] ?? ""}
        >
            <span className="mr-1.5 size-2 rounded-full bg-current" />

            {state}
        </Badge>
    );
}