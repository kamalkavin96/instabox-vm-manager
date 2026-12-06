import {
    Cloud,
    ShieldCheck,
    RefreshCw,
    KeyRound,
    type LucideIcon,
} from "lucide-react";

import {
    Card,
    CardContent,
} from "@/components/ui/card";

import type {
    CloudflareAccount,
} from "../types/account.types";

interface AccountStatsProps {
    accounts: CloudflareAccount[];
}

interface StatCardProps {
    label: string;
    value: number;
    icon: LucideIcon;
    description: string;
}

function StatCard({
    label,
    value,
    icon: Icon,
    description,
}: StatCardProps) {

    return (
        <Card className="gap-0 py-0">
            <CardContent className="p-4">
                <div className="flex items-start justify-between">
                    <div>
                        <p className="text-sm text-muted-foreground">
                            {label}
                        </p>

                        <p className="mt-2 text-3xl font-semibold">
                            {value}
                        </p>
                    </div>

                    <div className="rounded-lg bg-muted p-2.5">
                        <Icon className="size-5 text-muted-foreground" />
                    </div>
                </div>

                <p className="mt-2 text-xs text-muted-foreground">
                    {description}
                </p>
            </CardContent>
        </Card>
    );
}

export function AccountStats({
    accounts,
}: AccountStatsProps) {

    const twoFactorEnabled = accounts.filter(
        (account) => account.enforceTwoFactor === true
    ).length;

    const apiEnabled = accounts.filter(
        (account) => account.apiAccessEnabled === true
    ).length;

    const synchronized = accounts.filter(
        (account) => Boolean(account.syncedAt)
    ).length;

    return (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <StatCard
                label="Total Accounts"
                value={accounts.length}
                icon={Cloud}
                description="Registered Cloudflare accounts"
            />

            <StatCard
                label="2FA Enforced"
                value={twoFactorEnabled}
                icon={ShieldCheck}
                description="Accounts enforcing two-factor authentication"
            />

            <StatCard
                label="API Access Enabled"
                value={apiEnabled}
                icon={KeyRound}
                description="Accounts reporting API access enabled"
            />

            <StatCard
                label="Synchronized"
                value={synchronized}
                icon={RefreshCw}
                description="Accounts with synchronization history"
            />

        </div>
    );
}