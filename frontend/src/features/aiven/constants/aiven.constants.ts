import {
    Database,
    Workflow,
    Search,
    Zap,
    // ChartColumn,
    // Activity,
    // Network,
    // GitBranch,
    // Gauge,
    // Boxes,
} from "lucide-react";

export const AIVEN_BASE_PATH = "/aiven";

export const AIVEN_SERVICES = [
    {
        type: "pg",
        slug: "postgresql",
        label: "PostgreSQL",
        icon: Database,
    },
    {
        type: "kafka",
        slug: "kafka",
        label: "Apache Kafka",
        icon: Workflow,
    },
    {
        type: "opensearch",
        slug: "opensearch",
        label: "OpenSearch",
        icon: Search,
    },
    {
        type: "valkey",
        slug: "valkey",
        label: "Valkey",
        icon: Zap,
    },

    // Disabled services

    // {
    //     type: "mysql",
    //     slug: "mysql",
    //     label: "MySQL",
    //     icon: Database,
    // },
    // {
    //     type: "clickhouse",
    //     slug: "clickhouse",
    //     label: "ClickHouse",
    //     icon: ChartColumn,
    // },
    // {
    //     type: "flink",
    //     slug: "flink",
    //     label: "Apache Flink",
    //     icon: Activity,
    // },
    // {
    //     type: "kafkaconnect",
    //     slug: "kafka-connect",
    //     label: "Kafka Connect",
    //     icon: Network,
    // },
    // {
    //     type: "mirrormaker",
    //     slug: "kafka-mirrormaker",
    //     label: "Kafka MirrorMaker",
    //     icon: GitBranch,
    // },
    // {
    //     type: "grafana",
    //     slug: "grafana",
    //     label: "Grafana",
    //     icon: Gauge,
    // },
    // {
    //     type: "thanos",
    //     slug: "metrics",
    //     label: "Metrics",
    //     icon: Activity,
    // },
    // {
    //     type: "datahub",
    //     slug: "datahub",
    //     label: "DataHub",
    //     icon: Boxes,
    // },
] as const;

export type AivenServiceType =
    (typeof AIVEN_SERVICES)[number]["type"];

export type AivenServiceSlug =
    (typeof AIVEN_SERVICES)[number]["slug"];

export function getAivenService(type: string) {
    return AIVEN_SERVICES.find(
        (service) => service.type === type
    );
}