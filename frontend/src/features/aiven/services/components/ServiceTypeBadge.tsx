import {
    Database,
    Radio,
    Search,
    Zap,
    Server,
    type LucideIcon,
} from "lucide-react";


interface ServiceTypeConfig {

    label: string;
    icon: LucideIcon;
    className: string;
}


const SERVICE_TYPES: Record<string, ServiceTypeConfig> = {

    pg: {
        label: "PostgreSQL",
        icon: Database,
        className:
            "bg-blue-500/10 text-blue-700 dark:text-blue-400",
    },

    mysql: {
        label: "MySQL",
        icon: Database,
        className:
            "bg-orange-500/10 text-orange-700 dark:text-orange-400",
    },

    kafka: {
        label: "Kafka",
        icon: Radio,
        className:
            "bg-violet-500/10 text-violet-700 dark:text-violet-400",
    },

    opensearch: {
        label: "OpenSearch",
        icon: Search,
        className:
            "bg-cyan-500/10 text-cyan-700 dark:text-cyan-400",
    },

    valkey: {
        label: "Valkey",
        icon: Zap,
        className:
            "bg-red-500/10 text-red-700 dark:text-red-400",
    },

    redis: {
        label: "Redis",
        icon: Zap,
        className:
            "bg-red-500/10 text-red-700 dark:text-red-400",
    },
};


export function getServiceTypeConfig(
    serviceType: string,
): ServiceTypeConfig {

    const normalized = serviceType?.trim().toLowerCase();

    const key = normalized === "postgresql"
        ? "pg"
        : normalized;

    return SERVICE_TYPES[key] ?? {

        label: serviceType || "Unknown",

        icon: Server,

        className: "bg-muted text-muted-foreground",
    };
}


export function ServiceTypeIcon({
    serviceType,
}: {
    serviceType: string;
}) {

    const config = getServiceTypeConfig(serviceType);
    const Icon = config.icon;

    return (
        <div className={`
            flex size-8 shrink-0 items-center
            justify-center rounded-md
            ${config.className}
        `}>
            <Icon className="size-4" />
        </div>
    );
}


export function ServiceTypeBadge({
    serviceType,
}: {
    serviceType: string;
}) {

    const config = getServiceTypeConfig(serviceType);
    const Icon = config.icon;

    return (
        <span className={`
            inline-flex items-center gap-1.5
            rounded px-2 py-1 text-xs font-medium
            ${config.className}
        `}>

            <Icon className="size-3.5" />

            {config.label}

        </span>
    );
}