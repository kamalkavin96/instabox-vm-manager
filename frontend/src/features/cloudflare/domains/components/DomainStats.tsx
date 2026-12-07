import {

    Globe,
    ShieldCheck,
    CalendarClock,
    RefreshCw,
    AlertTriangle,

} from "lucide-react";

import {

    Card,
    CardContent,

} from "@/components/ui/card";

import type {
    CloudflareDomain,
} from "../types/domain.types";

import {
    isExpiringSoon,
} from "../utils/domain.utils";

export function DomainStats({
    domains,
}: {
    domains: CloudflareDomain[];
}) {

    const stats = [

        {
            title: "Total Domains",
            value: domains.length,
            icon: Globe,
            color: "text-blue-500",
        },

        {
            title: "Active",
            value: domains.filter(
                domain => domain.status === "active"
            ).length,
            icon: ShieldCheck,
            color: "text-green-500",
        },

        {
            title: "Expiring in 30 Days",
            value: domains.filter(
                domain => isExpiringSoon(domain)
            ).length,
            icon: CalendarClock,
            color: "text-amber-500",
        },

        {
            title: "Auto Renewal",
            value: domains.filter(
                domain => domain.autoRenew === true
            ).length,
            icon: RefreshCw,
            color: "text-emerald-500",
        },

        {
            title: "Expired",
            value: domains.filter(
                domain => domain.status === "expired"
            ).length,
            icon: AlertTriangle,
            color: "text-red-500",
        },

    ];

    return (

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">

            {stats.map(stat => (

                <Card key={stat.title}>

                    <CardContent className="flex items-center justify-between">

                        <div>

                            <p className="text-xs text-muted-foreground">
                                {stat.title}
                            </p>

                            <p className="mt-2 text-2xl font-semibold">
                                {stat.value}
                            </p>

                        </div>

                        <stat.icon
                            className={`size-7 ${stat.color}`}
                        />

                    </CardContent>

                </Card>

            ))}

        </div>

    );
}