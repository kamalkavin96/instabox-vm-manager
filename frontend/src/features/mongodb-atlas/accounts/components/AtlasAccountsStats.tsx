import {
    KeyRound,
    ShieldCheck,
    ShieldOff,
    ShieldAlert,
    Building2,
    FolderTree,
    Server,
    Database,
} from "lucide-react";

import AtlasStatsCard
    from "../../common/components/AtlasStatsCard";

import type {
    AtlasAccountSummaryResponse,
} from "../types/atlasAccount.types";


interface AtlasAccountsStatsProps {

    summary?: AtlasAccountSummaryResponse;

    isLoading?: boolean;

}


export default function AtlasAccountsStats({

    summary,

    isLoading = false,

}: AtlasAccountsStatsProps) {

    return (

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <AtlasStatsCard

                title="Total Accounts"

                value={summary?.totalAccounts}

                icon={KeyRound}

                isLoading={isLoading}

            />

            <AtlasStatsCard

                title="Active Accounts"

                value={summary?.activeAccounts}

                icon={ShieldCheck}

                tone="success"

                isLoading={isLoading}

            />

            <AtlasStatsCard

                title="Disabled Accounts"

                value={summary?.disabledAccounts}

                icon={ShieldOff}

                isLoading={isLoading}

            />

            <AtlasStatsCard

                title="Invalid Credentials"

                value={summary?.invalidCredentialAccounts}

                icon={ShieldAlert}

                tone="danger"

                isLoading={isLoading}

            />

            <AtlasStatsCard

                title="Organizations"

                value={summary?.totalOrganizations}

                icon={Building2}

                tone="info"

                isLoading={isLoading}

            />

            <AtlasStatsCard

                title="Projects"

                value={summary?.totalProjects}

                icon={FolderTree}

                tone="purple"

                isLoading={isLoading}

            />

            <AtlasStatsCard

                title="Clusters"

                value={summary?.totalClusters}

                icon={Server}

                tone="success"

                isLoading={isLoading}

            />

            <AtlasStatsCard

                title="Connections"

                value={summary?.totalConnections}

                icon={Database}

                tone="orange"

                isLoading={isLoading}

            />

        </div>

    );

}