import {
    Server,
    Cloud,
    Database,
    Activity,
    RefreshCw,
} from "lucide-react";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

const metrics = [
    {
        title: "Virtual Machines",
        value: "14",
        icon: Server,
    },
    {
        title: "Cloudflare Workers",
        value: "8",
        icon: Cloud,
    },
    {
        title: "Storage Buckets",
        value: "4",
        icon: Database,
    },
    {
        title: "Active Resources",
        value: "22",
        icon: Activity,
    },
];

export default function DashboardPage() {
    return (
        <>
            <AppPageHeader
                title="Dashboard"
                subtitle="Overview of your infrastructure resources"
                breadcrumb="Workspace / Dashboard"
                actions={
                    <Button
                        variant="outline"
                        onClick={() => window.location.reload()}
                    >
                        <RefreshCw size={16} />
                        Refresh
                    </Button>
                }
            />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                {metrics.map((metric) => {

                    const Icon = metric.icon;

                    return (
                        <Card
                            key={metric.title}
                            className="gap-3 shadow-none"
                        >
                            <CardHeader className="flex flex-row items-center justify-between">

                                <CardTitle className="text-sm font-medium">
                                    {metric.title}
                                </CardTitle>

                                <Icon
                                    size={18}
                                    className="text-muted-foreground"
                                />

                            </CardHeader>

                            <CardContent>
                                <div className="text-3xl font-semibold">
                                    {metric.value}
                                </div>

                                <p className="mt-1 text-xs text-muted-foreground">
                                    Demo infrastructure data
                                </p>
                            </CardContent>
                        </Card>
                    );
                })}

            </div>
        </>
    );
}