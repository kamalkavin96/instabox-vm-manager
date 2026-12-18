import {
    Users,
    UserCheck,
    UserX,
    KeyRound,
    ShieldCheck,
    CircleAlert,
    type LucideIcon,
} from "lucide-react";

import type {
    AtlasAccountSummaryResponse,
} from "../types/atlasAccount.types";


// =============================================================
// STAT CARD
// =============================================================

interface AccountStatCardProps {

    title: string;
    value: number | undefined;
    icon: LucideIcon;
    iconClassName: string;
    loading?: boolean;

}


function AccountStatCard({
    title,
    value,
    icon: Icon,
    iconClassName,
    loading = false,
}: AccountStatCardProps) {

    return (

        <div className="
            flex items-center gap-3
            rounded-lg border
            bg-card px-4 py-3
        ">

            <div className={`
                flex size-10 shrink-0
                items-center justify-center
                rounded-md
                ${iconClassName}
            `}>

                <Icon className="size-5" />

            </div>

            <div className="min-w-0 space-y-0.5">

                <p className="text-xs font-medium text-muted-foreground">

                    {title}

                </p>

                {loading ? (

                    <div className="
                        h-7 w-12 animate-pulse
                        rounded bg-muted
                    " />

                ) : (

                    <p className="
                        text-2xl font-semibold
                        leading-7 tracking-tight
                        tabular-nums
                    ">

                        {value?.toLocaleString("en-IN") ?? "—"}

                    </p>

                )}

            </div>

        </div>

    );

}


// =============================================================
// ACCOUNT STATISTICS
// =============================================================

interface AtlasAccountsStatsProps {

    summary?: AtlasAccountSummaryResponse | undefined;

    isLoading?: boolean;

}


export default function AtlasAccountsStats({
    summary,
    isLoading = false,
}: AtlasAccountsStatsProps) {

    return (

        <div className="
            grid grid-cols-1 gap-3
            sm:grid-cols-2
            lg:grid-cols-3
            2xl:grid-cols-6
        ">

            <AccountStatCard

                title="Total Accounts"

                value={summary?.totalAccounts}

                icon={Users}

                loading={isLoading}

                iconClassName="
                    bg-blue-500/10
                    text-blue-700
                    dark:text-blue-400
                "

            />


            <AccountStatCard

                title="Active Accounts"

                value={summary?.activeAccounts}

                icon={UserCheck}

                loading={isLoading}

                iconClassName="
                    bg-green-500/10
                    text-green-700
                    dark:text-green-400
                "

            />


            <AccountStatCard

                title="Disabled Accounts"

                value={summary?.disabledAccounts}

                icon={UserX}

                loading={isLoading}

                iconClassName="
                    bg-slate-500/10
                    text-slate-700
                    dark:text-slate-400
                "

            />


            <AccountStatCard

                title="API Key Accounts"

                value={summary?.apiKeyAccounts}

                icon={KeyRound}

                loading={isLoading}

                iconClassName="
                    bg-violet-500/10
                    text-violet-700
                    dark:text-violet-400
                "

            />


            <AccountStatCard

                title="Service Accounts"

                value={summary?.serviceAccounts}

                icon={ShieldCheck}

                loading={isLoading}

                iconClassName="
                    bg-cyan-500/10
                    text-cyan-700
                    dark:text-cyan-400
                "

            />


            <AccountStatCard

                title="Invalid Credentials"

                value={summary?.invalidCredentialAccounts}

                icon={CircleAlert}

                loading={isLoading}

                iconClassName="
                    bg-red-500/10
                    text-red-700
                    dark:text-red-400
                "

            />

        </div>

    );

}
