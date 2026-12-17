import {
    ArrowLeft,
    Building2,
    RefreshCw,
    Loader2,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";

import AtlasCopyableId from "../../common/components/AtlasCopyableId";
import AtlasResourceStatusBadge from "../../common/components/AtlasResourceStatusBadge";
import AtlasSyncStatusBadge from "../../common/components/AtlasSyncStatusBadge";
import AtlasSyncButton from "../../common/components/AtlasSyncButton";

import { ATLAS_ROUTES } from "../../common/constants/atlas.routes";

import type {
    AtlasOrganizationResponse,
} from "../types/atlasOrganization.types";

interface AtlasOrganizationDetailsHeaderProps {
    organization: AtlasOrganizationResponse;
    isRefreshing?: boolean;
    isSyncing?: boolean;
    isBusy?: boolean;
    syncDisabled?: boolean;
    onRefresh: () => void | Promise<void>;
    onSync: () => void | Promise<void>;
}

export default function AtlasOrganizationDetailsHeader({
    organization,
    isRefreshing = false,
    isSyncing = false,
    isBusy = false,
    syncDisabled = false,
    onRefresh,
    onSync,
}: AtlasOrganizationDetailsHeaderProps) {

    const navigate = useNavigate();

    return (
        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">

            <div className="flex items-start gap-4">

                <Button
                    variant="outline"
                    size="icon"
                    aria-label="Back to organizations"
                    onClick={() =>
                        navigate(ATLAS_ROUTES.ORGANIZATIONS)
                    }
                >
                    <ArrowLeft className="size-4" />
                </Button>

                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border bg-blue-500/10">

                    <Building2 className="size-6 text-blue-600 dark:text-blue-400" />

                </div>

                <div className="min-w-0 space-y-2">

                    <h1 className="break-words text-2xl font-semibold tracking-tight">
                        {organization.organizationName}
                    </h1>

                    <div className="flex flex-wrap items-center gap-2">

                        <AtlasResourceStatusBadge
                            status={organization.resourceStatus}
                        />

                        <AtlasSyncStatusBadge
                            status={
                                isSyncing
                                    ? "SYNCING"
                                    : organization.syncStatus
                            }
                        />

                    </div>

                    <AtlasCopyableId
                        value={organization.organizationId}
                        label="Atlas Organization ID"
                        maxLength={24}
                    />

                    {organization.description && (

                        <p className="text-sm text-muted-foreground">
                            {organization.description}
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
                        || syncDisabled
                        || organization.syncStatus === "SYNCING"
                    }
                    onSync={onSync}
                />

            </div>

        </div>
    );
}
