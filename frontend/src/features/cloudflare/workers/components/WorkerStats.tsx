import {
    Code2,
    Activity,
    Globe,
    Rocket,
} from "lucide-react";

import {
    Card,
    CardContent,
} from "@/components/ui/card";

import type {
    CloudflareWorker,
} from "../types/worker.types";

interface WorkerStatsProps {
    workers: CloudflareWorker[];
}

export function WorkerStats({
    workers,
}: WorkerStatsProps) {

    const stats = [
        {
            label: "Total Workers",
            value: workers.length,
            icon: Code2,
            color: "text-orange-500",
        },
        {
            label: "Deployed",
            value: workers.filter(
                (worker) => worker.workerDeployedAt
            ).length,
            icon: Rocket,
            color: "text-emerald-500",
        },
        {
            label: "Observability Enabled",
            value: workers.filter(
                (worker) => worker.observabilityEnabled
            ).length,
            icon: Activity,
            color: "text-blue-500",
        },
        {
            label: "Subdomain Enabled",
            value: workers.filter(
                (worker) => worker.subdomainEnabled
            ).length,
            icon: Globe,
            color: "text-purple-500",
        },
    ];

    return (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

            {stats.map(({ label, value, icon: Icon, color }) => (

                <Card key={label} className="gap-0 py-0">

                    <CardContent className="p-4">

                        <div className="flex items-center justify-between">

                            <p className="text-sm text-muted-foreground">
                                {label}
                            </p>

                            <Icon className={`size-5 ${color}`} />

                        </div>

                        <p className="mt-3 text-3xl font-semibold">
                            {value}
                        </p>

                    </CardContent>

                </Card>

            ))}

        </div>
    );
}