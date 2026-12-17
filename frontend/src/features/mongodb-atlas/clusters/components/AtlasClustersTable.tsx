import {
    Server,
    ArrowUpRight,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
} from "lucide-react";

import { Link } from "react-router-dom";
import { skipToken } from "@reduxjs/toolkit/query";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    useGetAtlasAccountQuery,
} from "../../accounts/api/atlasAccountApi";

import {
    useGetAtlasOrganizationQuery,
} from "../../organizations/api/atlasOrganizationApi";

import {
    useGetAtlasProjectQuery,
} from "../../projects/api/atlasProjectApi";

import AtlasBadge from "../../common/components/AtlasBadge";
import AtlasCopyableId from "../../common/components/AtlasCopyableId";
import AtlasDeploymentTypeBadge from "../../common/components/AtlasDeploymentTypeBadge";
import AtlasProviderBadge from "../../common/components/AtlasProviderBadge";
import AtlasResourceStatusBadge from "../../common/components/AtlasResourceStatusBadge";
import AtlasSyncStatusBadge from "../../common/components/AtlasSyncStatusBadge";
import AtlasResourceActions from "../../common/components/AtlasResourceActions";
import AtlasEmptyState from "../../common/components/AtlasEmptyState";

import {
    ATLAS_ROUTES,
} from "../../common/constants/atlas.routes";

import {
    ATLAS_PAGE_SIZE_OPTIONS,
} from "../../common/constants/atlas.constants";

import {
    formatAtlasDateTime,
    formatAtlasNumber,
    formatAtlasStorage,
    formatAtlasEnum,
} from "../../common/utils/atlasFormat.utils";

import type {
    AtlasClusterResponse,
    AtlasClusterPageResponse,
} from "../types/atlasCluster.types";


// ============================================================
// PARENT RESOURCE CELL
// ============================================================

interface ParentCellProps {
    kind: "account" | "organization" | "project";
    id: string;
}

function ParentCell({ kind, id }: ParentCellProps) {

    const account = useGetAtlasAccountQuery(
        kind === "account" && id ? id : skipToken,
    );

    const organization = useGetAtlasOrganizationQuery(
        kind === "organization" && id ? id : skipToken,
    );

    const project = useGetAtlasProjectQuery(
        kind === "project" && id ? id : skipToken,
    );

    const query =
        kind === "account"
            ? account
            : kind === "organization"
                ? organization
                : project;

    const name =
        kind === "account"
            ? account.currentData?.accountName
            : kind === "organization"
                ? organization.currentData?.organizationName
                : project.currentData?.projectName;

    const path =
        kind === "account"
            ? ATLAS_ROUTES.ACCOUNT_DETAILS(id)
            : kind === "organization"
                ? ATLAS_ROUTES.ORGANIZATION_DETAILS(id)
                : ATLAS_ROUTES.PROJECT_DETAILS(id);

    if (query.isFetching && !name) {
        return <Skeleton className="h-4 w-24" />;
    }

    if (!name) {
        return (
            <AtlasCopyableId
                value={id}
                label={`${kind} ID`}
                maxLength={12}
            />
        );
    }

    return (
        <Link
            to={path}
            className="text-sm font-medium hover:text-primary hover:underline"
        >
            {name}
        </Link>
    );
}


// ============================================================
// CLUSTER STATE
// ============================================================

function ClusterState({
    cluster,
}: {
    cluster: AtlasClusterResponse;
}) {

    if (cluster.paused === true) {
        return <AtlasBadge tone="warning">Paused</AtlasBadge>;
    }

    const state = cluster.stateName?.toUpperCase();

    if (state === "IDLE") {
        return <AtlasBadge tone="success">Idle</AtlasBadge>;
    }

    if (state === "CREATING" || state === "UPDATING") {
        return (
            <AtlasBadge tone="info">
                {formatAtlasEnum(state)}
            </AtlasBadge>
        );
    }

    if (state === "DELETING" || state === "DELETED") {
        return (
            <AtlasBadge tone="danger">
                {formatAtlasEnum(state)}
            </AtlasBadge>
        );
    }

    return (
        <AtlasBadge tone="neutral">
            {formatAtlasEnum(state)}
        </AtlasBadge>
    );
}


// ============================================================
// PROPS
// ============================================================

interface AtlasClustersTableProps {
    data?: AtlasClusterPageResponse;
    page: number;
    pageSize: number;
    isLoading?: boolean;
    isFetching?: boolean;
    isSyncingAll?: boolean;
    syncingClusterId?: string | null;
    deletingClusterId?: string | null;
    hideAccountColumn?: boolean;
    hideOrganizationColumn?: boolean;
    hideProjectColumn?: boolean;
    hasFilters?: boolean;
    onView: (cluster: AtlasClusterResponse) => void;
    onSync: (cluster: AtlasClusterResponse) => void;
    onDelete: (cluster: AtlasClusterResponse) => void;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
    onResetFilters: () => void;
}


// ============================================================
// MAIN TABLE
// ============================================================

export default function AtlasClustersTable({
    data,
    page,
    pageSize,
    isLoading = false,
    isFetching = false,
    isSyncingAll = false,
    syncingClusterId,
    deletingClusterId,
    hideAccountColumn = false,
    hideOrganizationColumn = false,
    hideProjectColumn = false,
    hasFilters = false,
    onView,
    onSync,
    onDelete,
    onPageChange,
    onPageSizeChange,
    onResetFilters,
}: AtlasClustersTableProps) {

    const clusters = data?.content ?? [];
    const totalElements = data?.totalElements ?? 0;
    const totalPages = data?.totalPages ?? 0;

    const columnCount =
        10
        + (hideAccountColumn ? 0 : 1)
        + (hideOrganizationColumn ? 0 : 1)
        + (hideProjectColumn ? 0 : 1);

    const firstItem =
        clusters.length > 0 ? page * pageSize + 1 : 0;

    const lastItem =
        clusters.length > 0
            ? Math.min(
                page * pageSize + clusters.length,
                totalElements,
            )
            : 0;

    const operationInProgress =
        isSyncingAll
        || Boolean(syncingClusterId)
        || Boolean(deletingClusterId);

    return (
        <div className="overflow-hidden rounded-lg border">

            {isFetching && !isLoading && (
                <div className="h-0.5 animate-pulse bg-primary" />
            )}

            <div className="overflow-x-auto">

                <Table>

                    <TableHeader>
                        <TableRow className="bg-muted/50">

                            <TableHead className="min-w-48">
                                Cluster
                            </TableHead>

                            {!hideAccountColumn && (
                                <TableHead>Account</TableHead>
                            )}

                            {!hideOrganizationColumn && (
                                <TableHead>Organization</TableHead>
                            )}

                            {!hideProjectColumn && (
                                <TableHead>Project</TableHead>
                            )}

                            <TableHead>Deployment</TableHead>
                            <TableHead>Provider / Region</TableHead>
                            <TableHead>Instance / Version</TableHead>
                            <TableHead>Storage</TableHead>
                            <TableHead>Backup</TableHead>
                            <TableHead>State</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Synchronization</TableHead>
                            <TableHead className="text-right">
                                Actions
                            </TableHead>

                        </TableRow>
                    </TableHeader>

                    <TableBody>

                        {isLoading ? (

                            Array.from({ length: 5 }).map((_, row) => (
                                <TableRow key={row}>

                                    {Array.from({
                                        length: columnCount,
                                    }).map((_, column) => (
                                        <TableCell key={column}>
                                            <Skeleton className="h-5 w-24" />
                                        </TableCell>
                                    ))}

                                </TableRow>
                            ))

                        ) : clusters.length === 0 ? (

                            <TableRow>
                                <TableCell
                                    colSpan={columnCount}
                                    className="p-4"
                                >
                                    <AtlasEmptyState
                                        icon={Server}
                                        title={
                                            hasFilters
                                                ? "No matching clusters"
                                                : "No Atlas clusters"
                                        }
                                        description={
                                            hasFilters
                                                ? "Try changing your filters."
                                                : "Synchronize Atlas resources to import clusters."
                                        }
                                        action={
                                            hasFilters ? (
                                                <Button
                                                    variant="outline"
                                                    onClick={onResetFilters}
                                                >
                                                    Reset Filters
                                                </Button>
                                            ) : undefined
                                        }
                                    />
                                </TableCell>
                            </TableRow>

                        ) : (

                            clusters.map(cluster => {

                                const isSyncing =
                                    syncingClusterId === cluster.id
                                    || cluster.syncStatus === "SYNCING";

                                const isDeleting =
                                    deletingClusterId === cluster.id;

                                return (
                                    <TableRow key={cluster.id}>

                                        <TableCell>
                                            <div className="space-y-1">

                                                <button
                                                    type="button"
                                                    className="inline-flex items-center gap-1 text-left font-medium hover:text-primary hover:underline"
                                                    onClick={() => onView(cluster)}
                                                >
                                                    {cluster.clusterName}

                                                    <ArrowUpRight className="size-3 text-muted-foreground" />
                                                </button>

                                                {cluster.clusterId && (
                                                    <AtlasCopyableId
                                                        value={cluster.clusterId}
                                                        label="Atlas Cluster ID"
                                                        maxLength={16}
                                                    />
                                                )}

                                                <p className="text-xs text-muted-foreground">
                                                    {formatAtlasEnum(cluster.clusterType)}
                                                </p>

                                            </div>
                                        </TableCell>

                                        {!hideAccountColumn && (
                                            <TableCell>
                                                <ParentCell
                                                    kind="account"
                                                    id={cluster.accountId}
                                                />
                                            </TableCell>
                                        )}

                                        {!hideOrganizationColumn && (
                                            <TableCell>
                                                <ParentCell
                                                    kind="organization"
                                                    id={cluster.organizationId}
                                                />
                                            </TableCell>
                                        )}

                                        {!hideProjectColumn && (
                                            <TableCell>
                                                <ParentCell
                                                    kind="project"
                                                    id={cluster.projectId}
                                                />
                                            </TableCell>
                                        )}

                                        <TableCell>
                                            <AtlasDeploymentTypeBadge
                                                deploymentType={cluster.deploymentType}
                                            />
                                        </TableCell>

                                        <TableCell>
                                            <div className="space-y-1">

                                                <AtlasProviderBadge
                                                    provider={cluster.providerName}
                                                />

                                                <p className="whitespace-nowrap text-xs text-muted-foreground">
                                                    {cluster.regionName ?? "—"}
                                                </p>

                                            </div>
                                        </TableCell>

                                        <TableCell>
                                            <div className="space-y-1">

                                                <p className="font-mono text-sm font-medium">
                                                    {cluster.instanceSize ?? "—"}
                                                </p>

                                                <p className="whitespace-nowrap text-xs text-muted-foreground">
                                                    MongoDB {cluster.mongoDbVersion
                                                        ?? cluster.mongoDbMajorVersion
                                                        ?? "—"}
                                                </p>

                                            </div>
                                        </TableCell>

                                        <TableCell className="whitespace-nowrap">
                                            {formatAtlasStorage(cluster.diskSizeGb)}
                                        </TableCell>

                                        <TableCell>
                                            <AtlasBadge
                                                tone={
                                                    cluster.backupEnabled === true
                                                        ? "success"
                                                        : "neutral"
                                                }
                                            >
                                                {cluster.backupEnabled === true
                                                    ? "Enabled"
                                                    : cluster.backupEnabled === false
                                                        ? "Disabled"
                                                        : "Unknown"}
                                            </AtlasBadge>
                                        </TableCell>

                                        <TableCell>
                                            <ClusterState cluster={cluster} />
                                        </TableCell>

                                        <TableCell>
                                            <AtlasResourceStatusBadge
                                                status={cluster.resourceStatus}
                                            />
                                        </TableCell>

                                        <TableCell>
                                            <div className="space-y-1">

                                                <AtlasSyncStatusBadge
                                                    status={
                                                        isSyncing
                                                            ? "SYNCING"
                                                            : cluster.syncStatus
                                                    }
                                                />

                                                <p className="whitespace-nowrap text-xs text-muted-foreground">
                                                    {formatAtlasDateTime(cluster.syncedAt)}
                                                </p>

                                            </div>
                                        </TableCell>

                                        <TableCell className="text-right">
                                            <AtlasResourceActions
                                                onView={() => onView(cluster)}
                                                onSync={() => onSync(cluster)}
                                                onDelete={() => onDelete(cluster)}
                                                isSyncing={isSyncing}
                                                isDeleting={isDeleting}
                                                syncDisabled={
                                                    operationInProgress || isSyncing
                                                }
                                                deleteDisabled={
                                                    operationInProgress || isSyncing
                                                }
                                            />
                                        </TableCell>

                                    </TableRow>
                                );
                            })

                        )}

                    </TableBody>
                </Table>

            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t p-4">

                <p className="text-sm text-muted-foreground">
                    Showing {formatAtlasNumber(firstItem)}
                    {" – "}
                    {formatAtlasNumber(lastItem)}
                    {" of "}
                    {formatAtlasNumber(totalElements)}
                    {" clusters"}
                </p>

                <div className="flex flex-wrap items-center gap-3">

                    <div className="flex items-center gap-2">

                        <span className="text-sm text-muted-foreground">
                            Rows
                        </span>

                        <Select
                            value={String(pageSize)}
                            disabled={isFetching}
                            onValueChange={value =>
                                onPageSizeChange(Number(value))
                            }
                        >
                            <SelectTrigger
                                className="w-20"
                                aria-label="Rows per page"
                            >
                                <SelectValue />
                            </SelectTrigger>

                            <SelectContent>
                                {ATLAS_PAGE_SIZE_OPTIONS.map(size => (
                                    <SelectItem
                                        key={size}
                                        value={String(size)}
                                    >
                                        {size}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                    </div>

                    <span className="whitespace-nowrap text-sm">
                        Page {totalPages === 0 ? 0 : page + 1}
                        {" of "}
                        {totalPages}
                    </span>

                    <div className="flex items-center gap-1">

                        <Button
                            variant="outline"
                            size="icon"
                            className="size-8"
                            aria-label="First page"
                            disabled={page === 0 || isFetching}
                            onClick={() => onPageChange(0)}
                        >
                            <ChevronsLeft className="size-4" />
                        </Button>

                        <Button
                            variant="outline"
                            size="icon"
                            className="size-8"
                            aria-label="Previous page"
                            disabled={page === 0 || isFetching}
                            onClick={() => onPageChange(page - 1)}
                        >
                            <ChevronLeft className="size-4" />
                        </Button>

                        <Button
                            variant="outline"
                            size="icon"
                            className="size-8"
                            aria-label="Next page"
                            disabled={
                                page + 1 >= totalPages || isFetching
                            }
                            onClick={() => onPageChange(page + 1)}
                        >
                            <ChevronRight className="size-4" />
                        </Button>

                        <Button
                            variant="outline"
                            size="icon"
                            className="size-8"
                            aria-label="Last page"
                            disabled={
                                page + 1 >= totalPages || isFetching
                            }
                            onClick={() =>
                                onPageChange(Math.max(0, totalPages - 1))
                            }
                        >
                            <ChevronsRight className="size-4" />
                        </Button>

                    </div>

                </div>

            </div>

        </div>
    );
}
