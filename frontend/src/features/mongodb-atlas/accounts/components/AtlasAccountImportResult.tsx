import {
    CheckCircle2,
    AlertTriangle,
    XCircle,
    Info,
    Building2,
    FolderTree,
    Server,
    Clock,
} from "lucide-react";

import type {
    LucideIcon,
} from "lucide-react";

import {
    Card,
    CardContent,
} from "@/components/ui/card";

import {
    Alert,
    AlertDescription,
    AlertTitle,
} from "@/components/ui/alert";

import AtlasAccountStatusBadge
    from "../../common/components/AtlasAccountStatusBadge";

import AtlasSyncStatusBadge
    from "../../common/components/AtlasSyncStatusBadge";

import AtlasAuthTypeBadge
    from "../../common/components/AtlasAuthTypeBadge";

import AtlasCopyableId
    from "../../common/components/AtlasCopyableId";

import {
    formatAtlasDuration,
} from "../../common/utils/atlasFormat.utils";

import type {
    AtlasResourceSyncResult,
} from "../../common/types/atlas.sync.types";

import type {
    AtlasCreateAccountResponse,
} from "../types/atlasAccount.types";


// ==================================================
// RESOURCE IMPORT CARD
// ==================================================

interface ResourceImportCardProps {

    title: string;

    icon: LucideIcon;

    result: AtlasResourceSyncResult;

}


function ResourceImportCard({

    title,

    icon: Icon,

    result,

}: ResourceImportCardProps) {

    return (

        <Card>

            <CardContent className="space-y-3 p-4">

                <div className="flex items-center gap-2">

                    <Icon className="size-4 text-muted-foreground" />

                    <h4 className="text-sm font-semibold">

                        {title}

                    </h4>

                </div>

                <div className="text-2xl font-bold tabular-nums">

                    {result.created + result.updated}

                </div>

                <div className="space-y-2 text-xs">

                    <div className="flex justify-between">

                        <span className="text-muted-foreground">

                            Created

                        </span>

                        <span className="font-medium text-emerald-600 dark:text-emerald-400">

                            {result.created}

                        </span>

                    </div>

                    <div className="flex justify-between">

                        <span className="text-muted-foreground">

                            Updated

                        </span>

                        <span className="font-medium text-blue-600 dark:text-blue-400">

                            {result.updated}

                        </span>

                    </div>

                    <div className="flex justify-between">

                        <span className="text-muted-foreground">

                            Unavailable

                        </span>

                        <span className="font-medium text-yellow-600 dark:text-yellow-400">

                            {result.unavailable}

                        </span>

                    </div>

                    <div className="flex justify-between">

                        <span className="text-muted-foreground">

                            Failed

                        </span>

                        <span className="font-medium text-destructive">

                            {result.failed}

                        </span>

                    </div>

                </div>

            </CardContent>

        </Card>

    );

}


// ==================================================
// COMPONENT PROPS
// ==================================================

interface AtlasAccountImportResultProps {

    result: AtlasCreateAccountResponse;

}


// ==================================================
// IMPORT RESULT
// ==================================================

export default function AtlasAccountImportResult({

    result,

}: AtlasAccountImportResultProps) {

    const {

        account,

        synchronization,

    } = result;


    const syncStatus = synchronization.syncStatus;

    const isSuccess = syncStatus === "SUCCESS";

    const isPartial = syncStatus === "PARTIAL_SUCCESS";

    const isFailed = syncStatus === "FAILED";


    const totalCreated =

        synchronization.organizations.created

        + synchronization.projects.created

        + synchronization.clusters.created;


    const totalUpdated =

        synchronization.organizations.updated

        + synchronization.projects.updated

        + synchronization.clusters.updated;


    const totalFailed =

        synchronization.organizations.failed

        + synchronization.projects.failed

        + synchronization.clusters.failed;


    return (

        <div className="space-y-5">

            {/* Import Status */}

            {isSuccess ? (

                <Alert className="border-emerald-500/30 bg-emerald-500/5">

                    <CheckCircle2 className="size-4 text-emerald-600" />

                    <AlertTitle>

                        Account added successfully

                    </AlertTitle>

                    <AlertDescription>

                        Your accessible MongoDB Atlas resources
                        have been synchronized.

                    </AlertDescription>

                </Alert>

            ) : isPartial ? (

                <Alert className="border-yellow-500/30 bg-yellow-500/5">

                    <AlertTriangle className="size-4 text-yellow-600" />

                    <AlertTitle>

                        Account added with warnings

                    </AlertTitle>

                    <AlertDescription>

                        The account was saved, but some resources
                        could not be synchronized. You can retry
                        synchronization from the Accounts page.

                    </AlertDescription>

                </Alert>

            ) : isFailed ? (

                <Alert variant="destructive">

                    <XCircle className="size-4" />

                    <AlertTitle>

                        Resource import failed

                    </AlertTitle>

                    <AlertDescription>

                        The account was saved, but resource
                        synchronization failed. Review its
                        configuration and retry synchronization.

                    </AlertDescription>

                </Alert>

            ) : (

                <Alert>

                    <Info className="size-4" />

                    <AlertTitle>

                        Account saved

                    </AlertTitle>

                    <AlertDescription>

                        Synchronization has not reported a
                        final successful result.

                    </AlertDescription>

                </Alert>

            )}


            {/* Account Information */}

            <Card>

                <CardContent className="space-y-3 p-4">

                    <div>

                        <h3 className="font-semibold">

                            {account.accountName}

                        </h3>

                        <AtlasCopyableId

                            value={account.id}

                            label="Account ID"

                            maxLength={24}

                        />

                    </div>

                    <div className="flex flex-wrap gap-2">

                        <AtlasAccountStatusBadge

                            status={account.status}

                            enabled={account.enabled}

                        />

                        <AtlasAuthTypeBadge

                            authType={account.authType}

                        />

                        <AtlasSyncStatusBadge

                            status={syncStatus}

                        />

                    </div>

                </CardContent>

            </Card>


            {/* Imported Resources */}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

                <ResourceImportCard

                    title="Organizations"

                    icon={Building2}

                    result={synchronization.organizations}

                />

                <ResourceImportCard

                    title="Projects"

                    icon={FolderTree}

                    result={synchronization.projects}

                />

                <ResourceImportCard

                    title="Clusters"

                    icon={Server}

                    result={synchronization.clusters}

                />

            </div>


            {/* Import Summary */}

            <div className="grid grid-cols-3 gap-3 rounded-lg border bg-muted/30 p-4 text-center">

                <div>

                    <p className="text-xs text-muted-foreground">

                        Created

                    </p>

                    <p className="text-lg font-semibold text-emerald-600 dark:text-emerald-400">

                        {totalCreated}

                    </p>

                </div>

                <div>

                    <p className="text-xs text-muted-foreground">

                        Updated

                    </p>

                    <p className="text-lg font-semibold text-blue-600 dark:text-blue-400">

                        {totalUpdated}

                    </p>

                </div>

                <div>

                    <p className="text-xs text-muted-foreground">

                        Resource Failures

                    </p>

                    <p className="text-lg font-semibold text-destructive">

                        {totalFailed}

                    </p>

                </div>

            </div>


            {/* Synchronization Error */}

            {synchronization.error && (

                <Alert variant="destructive">

                    <AlertTriangle className="size-4" />

                    <AlertTitle>

                        Synchronization Warning

                    </AlertTitle>

                    <AlertDescription className="break-words">

                        {synchronization.error}

                    </AlertDescription>

                </Alert>

            )}


            {/* Duration */}

            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">

                <Clock className="size-3.5" />

                Synchronization duration:

                <span className="font-medium text-foreground">

                    {formatAtlasDuration(
                        synchronization.durationMs,
                    )}

                </span>

            </div>

        </div>

    );

}