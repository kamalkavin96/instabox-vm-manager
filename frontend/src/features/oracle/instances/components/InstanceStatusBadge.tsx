import { Badge } from "@/components/ui/badge";

const colors: Record<string, string> = {

    RUNNING:
        "bg-emerald-500/10 text-emerald-600 border-emerald-500/30",

    STOPPED:
        "bg-slate-500/10 text-slate-600 border-slate-500/30",

    STARTING:
        "bg-blue-500/10 text-blue-600 border-blue-500/30",

    PROVISIONING:
        "bg-blue-500/10 text-blue-600 border-blue-500/30",

    STOPPING:
        "bg-amber-500/10 text-amber-600 border-amber-500/30",

    TERMINATING:
        "bg-orange-500/10 text-orange-600 border-orange-500/30",

    TERMINATED:
        "bg-red-500/10 text-red-600 border-red-500/30",

    MOVING:
        "bg-violet-500/10 text-violet-600 border-violet-500/30",
};

export default function InstanceStatusBadge({
    status,
}: {
    status: string;
}) {

    return (
        <Badge
            variant="outline"
            className={colors[status] ?? ""}
        >
            {status}
        </Badge>
    );
}