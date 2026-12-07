import { Badge } from "@/components/ui/badge";

interface Props {
    status: string;
}

export default function AwsDynamoDbStatusBadge({
    status,
}: Props) {

    const styles =
        status === "ACTIVE"
            ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600"
            : status === "CREATING" || status === "UPDATING"
                ? "border-amber-500/20 bg-amber-500/10 text-amber-600"
                : status === "DELETING"
                    ? "border-red-500/20 bg-red-500/10 text-red-600"
                    : "border-border bg-muted text-muted-foreground";

    return (
        <Badge
            variant="outline"
            className={`gap-1.5 text-[10px] ${styles}`}
        >
            <span className="size-1.5 rounded-full bg-current" />

            {status || "UNKNOWN"}
        </Badge>
    );
}