import {
    FolderTree,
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

import AtlasCopyableId
    from "../../common/components/AtlasCopyableId";

import AtlasResourceStatusBadge
    from "../../common/components/AtlasResourceStatusBadge";

import AtlasSyncStatusBadge
    from "../../common/components/AtlasSyncStatusBadge";

import AtlasResourceActions
    from "../../common/components/AtlasResourceActions";

import AtlasEmptyState
    from "../../common/components/AtlasEmptyState";

import {
    ATLAS_ROUTES,
} from "../../common/constants/atlas.routes";

import {
    ATLAS_PAGE_SIZE_OPTIONS,
} from "../../common/constants/atlas.constants";

import {
    formatAtlasDateTime,
    formatAtlasNumber,
} from "../../common/utils/atlasFormat.utils";

import type {
    AtlasProjectResponse,
    AtlasProjectPageResponse,
} from "../types/atlasProject.types";


// ==================================================
// ACCOUNT CELL
// ==================================================

function AccountNameCell({
    accountId,
}: {
    accountId: string;
}) {

    const {
        currentData: account,
        isFetching,
    } = useGetAtlasAccountQuery(
        accountId || skipToken,
    );

    if (isFetching && !account) {
        return <Skeleton className="h-4 w-24" />;
    }

    if (!account) {
        return (
            <AtlasCopyableId
                value={accountId}
                label="Account ID"
                maxLength={12}
            />
        );
    }

    return (
        <Link
            to={ATLAS_ROUTES.ACCOUNT_DETAILS(accountId)}
            className="text-sm font-medium hover:text-primary hover:underline"
        >
            {account.accountName}
        </Link>
    );
}


// ==================================================
// ORGANIZATION CELL
// ==================================================

function OrganizationNameCell({
    organizationId,
}: {
    organizationId: string;
}) {

    const {
        currentData: organization,
        isFetching,
    } = useGetAtlasOrganizationQuery(
        organizationId || skipToken,
    );

    if (isFetching && !organization) {
        return <Skeleton className="h-4 w-24" />;
    }

    if (!organization) {
        return (
            <AtlasCopyableId
                value={organizationId}
                label="Organization ID"
                maxLength={12}
            />
        );
    }

    return (
        <Link
            to={ATLAS_ROUTES.ORGANIZATION_DETAILS(
                organizationId,
            )}
            className="text-sm font-medium hover:text-primary hover:underline"
        >
            {organization.organizationName}
        </Link>
    );
}


// ==================================================
// PROPS
// ==================================================

interface AtlasProjectsTableProps {
    data?: AtlasProjectPageResponse;
    page: number;
    pageSize: number;
    isLoading?: boolean;
    isFetching?: boolean;
    isSyncingAll?: boolean;
    syncingProjectId?: string | null;
    deletingProjectId?: string | null;
    hideAccountColumn?: boolean;
    hideOrganizationColumn?: boolean;
    hasFilters?: boolean;
    onView: (project: AtlasProjectResponse) => void;
    onSync: (project: AtlasProjectResponse) => void;
    onDelete: (project: AtlasProjectResponse) => void;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
    onResetFilters: () => void;
}


// ==================================================
// MAIN TABLE
// ==================================================

export default function AtlasProjectsTable({
    data,
    page,
    pageSize,
    isLoading = false,
    isFetching = false,
    isSyncingAll = false,
    syncingProjectId,
    deletingProjectId,
    hideAccountColumn = false,
    hideOrganizationColumn = false,
    hasFilters = false,
    onView,
    onSync,
    onDelete,
    onPageChange,
    onPageSizeChange,
    onResetFilters,
}: AtlasProjectsTableProps) {

    const projects = data?.content ?? [];
    const totalElements = data?.totalElements ?? 0;
    const totalPages = data?.totalPages ?? 0;

    const columnCount =
        6
        + (hideAccountColumn ? 0 : 1)
        + (hideOrganizationColumn ? 0 : 1);

    const firstItem = projects.length > 0
        ? page * pageSize + 1
        : 0;

    const lastItem = projects.length > 0
        ? Math.min(
            page * pageSize + projects.length,
            totalElements,
        )
        : 0;

    const operationInProgress =
        isSyncingAll
        || Boolean(syncingProjectId)
        || Boolean(deletingProjectId);

    return (
        <div className="overflow-hidden rounded-lg border">

            {isFetching && !isLoading && (
                <div className="h-0.5 animate-pulse bg-primary" />
            )}

            <div className="overflow-x-auto">

                <Table>

                    <TableHeader>
                        <TableRow className="bg-muted/50">

                            <TableHead className="min-w-56">
                                Project Name
                            </TableHead>

                            {!hideAccountColumn && (
                                <TableHead className="min-w-36">
                                    Account
                                </TableHead>
                            )}

                            {!hideOrganizationColumn && (
                                <TableHead className="min-w-36">
                                    Organization
                                </TableHead>
                            )}

                            <TableHead>Status</TableHead>
                            <TableHead>Sync Status</TableHead>
                            <TableHead>Last Synced</TableHead>
                            <TableHead>Atlas Created At</TableHead>

                            <TableHead className="w-16 text-right">
                                Actions
                            </TableHead>

                        </TableRow>
                    </TableHeader>

                    <TableBody>

                        {isLoading ? (

                            Array.from({ length: 5 }).map(
                                (_, row) => (
                                    <TableRow key={row}>

                                        {Array.from({
                                            length: columnCount,
                                        }).map((_, column) => (
                                            <TableCell key={column}>
                                                <Skeleton className="h-5 w-24" />
                                            </TableCell>
                                        ))}

                                    </TableRow>
                                ),
                            )

                        ) : projects.length === 0 ? (

                            <TableRow>
                                <TableCell
                                    colSpan={columnCount}
                                    className="p-4"
                                >
                                    <AtlasEmptyState
                                        icon={FolderTree}
                                        title={
                                            hasFilters
                                                ? "No matching projects"
                                                : "No Atlas projects"
                                        }
                                        description={
                                            hasFilters
                                                ? "Try changing your search or filters."
                                                : "Synchronize your Atlas resources to import accessible projects."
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

                            projects.map(project => {

                                const isSyncing =
                                    syncingProjectId === project.id
                                    || project.syncStatus === "SYNCING";

                                const isDeleting =
                                    deletingProjectId === project.id;

                                return (
                                    <TableRow key={project.id}>

                                        {/* Project Name */}

                                        <TableCell>
                                            <div className="space-y-1">

                                                <button
                                                    type="button"
                                                    className="inline-flex items-center gap-1 text-left font-medium hover:text-primary hover:underline"
                                                    onClick={() =>
                                                        onView(project)
                                                    }
                                                >
                                                    {project.projectName}

                                                    <ArrowUpRight className="size-3 text-muted-foreground" />
                                                </button>

                                                <AtlasCopyableId
                                                    value={project.projectId}
                                                    label="Atlas Project ID"
                                                    maxLength={16}
                                                />

                                                {project.description && (
                                                    <p
                                                        title={project.description}
                                                        className="max-w-56 truncate text-xs text-muted-foreground"
                                                    >
                                                        {project.description}
                                                    </p>
                                                )}

                                            </div>
                                        </TableCell>

                                        {/* Parent Account */}

                                        {!hideAccountColumn && (
                                            <TableCell>
                                                <AccountNameCell
                                                    accountId={project.accountId}
                                                />
                                            </TableCell>
                                        )}

                                        {/* Parent Organization */}

                                        {!hideOrganizationColumn && (
                                            <TableCell>
                                                <OrganizationNameCell
                                                    organizationId={
                                                        project.organizationId
                                                    }
                                                />
                                            </TableCell>
                                        )}

                                        {/* Resource Status */}

                                        <TableCell>
                                            <AtlasResourceStatusBadge
                                                status={project.resourceStatus}
                                            />
                                        </TableCell>

                                        {/* Sync Status */}

                                        <TableCell>
                                            <AtlasSyncStatusBadge
                                                status={
                                                    isSyncing
                                                        ? "SYNCING"
                                                        : project.syncStatus
                                                }
                                            />
                                        </TableCell>

                                        {/* Last Synced */}

                                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                                            {formatAtlasDateTime(
                                                project.syncedAt,
                                            )}
                                        </TableCell>

                                        {/* Atlas Created At */}

                                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                                            {formatAtlasDateTime(
                                                project.atlasCreatedAt,
                                            )}
                                        </TableCell>

                                        {/* Actions */}

                                        <TableCell className="text-right">
                                            <AtlasResourceActions
                                                onView={() => onView(project)}
                                                onSync={() => onSync(project)}
                                                onDelete={() => onDelete(project)}
                                                isSyncing={isSyncing}
                                                isDeleting={isDeleting}
                                                syncDisabled={
                                                    operationInProgress
                                                    || isSyncing
                                                }
                                                deleteDisabled={
                                                    operationInProgress
                                                    || isSyncing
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

            {/* Pagination */}

            <div className="flex flex-wrap items-center justify-between gap-4 border-t p-4">

                <p className="text-sm text-muted-foreground">
                    Showing {formatAtlasNumber(firstItem)}
                    {" – "}
                    {formatAtlasNumber(lastItem)}
                    {" of "}
                    {formatAtlasNumber(totalElements)}
                    {" projects"}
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
                                page + 1 >= totalPages
                                || isFetching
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
                                page + 1 >= totalPages
                                || isFetching
                            }
                            onClick={() =>
                                onPageChange(
                                    Math.max(0, totalPages - 1),
                                )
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