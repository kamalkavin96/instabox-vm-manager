import { Badge } from "@/components/ui/badge";

export default function StorageStatusBadge({
    status,
}: {
    status?: string | null;
}) {

    const state = status ?? "UNKNOWN";

    const colors: Record<string, string> = {

        AVAILABLE:
            "bg-emerald-500/10 text-emerald-600 border-emerald-500/30",

        ATTACHED:
            "bg-emerald-500/10 text-emerald-600 border-emerald-500/30",

        PROVISIONING:
            "bg-blue-500/10 text-blue-600 border-blue-500/30",

        CREATING:
            "bg-blue-500/10 text-blue-600 border-blue-500/30",

        RESTORING:
            "bg-blue-500/10 text-blue-600 border-blue-500/30",

        TERMINATING:
            "bg-amber-500/10 text-amber-600 border-amber-500/30",

        TERMINATED:
            "bg-red-500/10 text-red-600 border-red-500/30",

        FAULTY:
            "bg-red-500/10 text-red-600 border-red-500/30",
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