import {
    Cloud,
    ShieldCheck,
    ShieldAlert,
    Globe2,
} from "lucide-react";

import {
    Card,
    CardContent,
} from "@/components/ui/card";

import type {
    OracleTenancy,
} from "../types/tenancy.types";

interface TenancyStatsProps {
    tenancies: OracleTenancy[];
}

export default function TenancyStats({
    tenancies,
}: TenancyStatsProps) {

    const verified = tenancies.filter(
        (item) => item.credentialsVerified,
    ).length;

    const regions = new Set(
        tenancies.map((item) => item.region),
    ).size;

    const stats = [
        {
            label: "Total Tenancies",
            value: tenancies.length,
            icon: Cloud,
            color: "text-blue-500",
            background: "bg-blue-500/10",
        },
        {
            label: "Verified",
            value: verified,
            icon: ShieldCheck,
            color: "text-emerald-500",
            background: "bg-emerald-500/10",
        },
        {
            label: "Unverified",
            value: tenancies.length - verified,
            icon: ShieldAlert,
            color: "text-amber-500",
            background: "bg-amber-500/10",
        },
        {
            label: "Default Regions",
            value: regions,
            icon: Globe2,
            color: "text-violet-500",
            background: "bg-violet-500/10",
        },
    ];

    return (
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">

            {stats.map((stat) => (

                <Card key={stat.label}>

                    <CardContent className="flex items-center gap-4 p-5">

                        <div
                            className={`rounded-xl p-3 ${stat.background}`}
                        >
                            <stat.icon
                                className={`size-5 ${stat.color}`}
                            />
                        </div>

                        <div>

                            <p className="text-sm text-muted-foreground">
                                {stat.label}
                            </p>

                            <p className="text-2xl font-semibold">
                                {stat.value}
                            </p>

                        </div>

                    </CardContent>

                </Card>

            ))}

        </div>
    );
}