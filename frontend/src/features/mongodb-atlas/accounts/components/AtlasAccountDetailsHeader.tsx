import {
    ArrowLeft,
    KeyRound,
    RefreshCw,
    Loader2,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";

import AtlasAccountStatusBadge from "../../common/components/AtlasAccountStatusBadge";
import AtlasAuthTypeBadge from "../../common/components/AtlasAuthTypeBadge";
import AtlasSyncStatusBadge from "../../common/components/AtlasSyncStatusBadge";
import AtlasCopyableId from "../../common/components/AtlasCopyableId";
import AtlasSyncButton from "../../common/components/AtlasSyncButton";

import { ATLAS_ROUTES } from "../../common/constants/atlas.routes";

import type { AtlasAccountResponse } from "../types/atlasAccount.types";

interface AtlasAccountDetailsHeaderProps {
    account: AtlasAccountResponse;
    isRefreshing?: boolean;
    isSyncing?: boolean;
    isBusy?: boolean;
    onRefresh: () => void | Promise<void>;
    onSync: () => void | Promise<void>;
}

export default function AtlasAccountDetailsHeader({
    account,
    isRefreshing = false,
    isSyncing = false,
    isBusy = false,
    onRefresh,
    onSync,
}: AtlasAccountDetailsHeaderProps) {

    const navigate = useNavigate();

    return (
        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">

            <div className="flex items-start gap-4">

                <Button
                    variant="outline"
                    size="icon"
                    aria-label="Back to accounts"
                    onClick={() => navigate(ATLAS_ROUTES.ACCOUNTS)}
                >
                    <ArrowLeft className="size-4" />
                </Button>

                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border bg-emerald-500/10">
                    <KeyRound className="size-6 text-emerald-600 dark:text-emerald-400" />
                </div>

                <div className="min-w-0 space-y-2">

                    <h1 className="break-words text-2xl font-semibold tracking-tight">
                        {account.accountName}
                    </h1>

                    <div className="flex flex-wrap items-center gap-2">

                        <AtlasAccountStatusBadge
                            status={account.status}
                            enabled={account.enabled}
                        />

                        <AtlasAuthTypeBadge authType={account.authType} />

                        <AtlasSyncStatusBadge
                            status={isSyncing ? "SYNCING" : account.syncStatus}
                        />

                    </div>

                    <AtlasCopyableId
                        value={account.id}
                        label="Account ID"
                        maxLength={24}
                    />

                    {account.description && (
                        <p className="text-sm text-muted-foreground">
                            {account.description}
                        </p>
                    )}

                </div>

            </div>

            <div className="flex flex-wrap items-center gap-2">

                <Button
                    variant="outline"
                    disabled={isRefreshing}
                    onClick={() => void onRefresh()}
                >
                    {isRefreshing ? (
                        <Loader2 className="mr-2 size-4 animate-spin" />
                    ) : (
                        <RefreshCw className="mr-2 size-4" />
                    )}

                    Refresh
                </Button>

                <AtlasSyncButton
                    label="Synchronize"
                    isSyncing={isSyncing}
                    disabled={
                        isBusy
                        || !account.enabled
                        || account.syncStatus === "SYNCING"
                    }
                    onSync={onSync}
                />

            </div>

        </div>
    );
}
