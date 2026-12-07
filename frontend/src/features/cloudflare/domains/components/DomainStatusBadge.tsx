import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const statusColors: Record<string, string> = {

    active:
        "bg-green-500/10 text-green-600 border-green-500/20",

    registration_pending:
        "bg-blue-500/10 text-blue-600 border-blue-500/20",

    transfer_pending:
        "bg-blue-500/10 text-blue-600 border-blue-500/20",

    expired:
        "bg-red-500/10 text-red-600 border-red-500/20",

    suspended:
        "bg-red-500/10 text-red-600 border-red-500/20",

    redemption_period:
        "bg-amber-500/10 text-amber-600 border-amber-500/20",

    pending_delete:
        "bg-red-500/10 text-red-600 border-red-500/20",

};

export function DomainStatusBadge({
    status,
}: {
    status?: string | null;
}) {

    return (

        <Badge
            variant="outline"
            className={cn(
                "capitalize",
                statusColors[status ?? ""]
                ?? "bg-muted text-muted-foreground"
            )}
        >

            {status?.replaceAll("_", " ") ?? "Unknown"}

        </Badge>

    );
}