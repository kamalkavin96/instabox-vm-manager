import { Badge } from "@/components/ui/badge";

interface Props {
    stage: string | null;
}

const statusStyles: Record<string, string> = {
    RUNNING:
        "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",

    RUNNING_BUILDING:
        "border-blue-500/30 bg-blue-500/10 text-blue-500",

    BUILDING:
        "border-blue-500/30 bg-blue-500/10 text-blue-500",

    STARTING:
        "border-blue-500/30 bg-blue-500/10 text-blue-500",

    SLEEPING:
        "border-amber-500/30 bg-amber-500/10 text-amber-500",

    PAUSED:
        "border-gray-500/30 bg-gray-500/10 text-gray-500",

    STOPPED:
        "border-gray-500/30 bg-gray-500/10 text-gray-500",

    BUILD_ERROR:
        "border-red-500/30 bg-red-500/10 text-red-500",

    RUNTIME_ERROR:
        "border-red-500/30 bg-red-500/10 text-red-500",

    CONFIG_ERROR:
        "border-red-500/30 bg-red-500/10 text-red-500",

    NO_APP_FILE:
        "border-red-500/30 bg-red-500/10 text-red-500",
};

export default function SpaceStatusBadge({ stage }: Props) {

    const status = stage?.toUpperCase() || "UNKNOWN";

    const isActive = [
        "RUNNING",
        "RUNNING_BUILDING",
        "BUILDING",
        "STARTING",
    ].includes(status);

    return (
        <Badge
            variant="outline"
            className={`gap-1.5 ${
                statusStyles[status] ??
                "bg-muted text-muted-foreground"
            }`}
        >
            <span
                className={`size-2 rounded-full bg-current ${
                    isActive ? "animate-pulse" : ""
                }`}
            />

            {status.replaceAll("_", " ")}
        </Badge>
    );
}