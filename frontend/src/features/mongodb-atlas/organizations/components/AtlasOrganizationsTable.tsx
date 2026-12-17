import {
    Building2,
    ArrowUpRight,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
} from "lucide-react";

import {
    Link,
} from "react-router-dom";

import {
    skipToken,
} from "@reduxjs/toolkit/query";

import {
    Button,
} from "@/components/ui/button";

import {
    Skeleton,
} from "@/components/ui/skeleton";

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
    AtlasOrganizationResponse,
    AtlasOrganizationPageResponse,
} from "../types/atlasOrganization.types";


// ==================================================
// ACCOUNT NAME CELL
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
// PROPS
// ==================================================

interface AtlasOrganizationsTableProps {

    data?: AtlasOrganizationPageResponse;

    page: number;

    pageSize: number;

    isLoading?: boolean;

    isFetching?: boolean;

    isSyncingAll?: boolean;

    syncingOrganizationId?: string | null;

    deletingOrganizationId?: string | null;

    hideAccountColumn?: boolean;

    hasFilters?: boolean;

    onView: (organization: AtlasOrganizationResponse) => void;

    onSync: (organization: AtlasOrganizationResponse) => void;

    onDelete: (organization: AtlasOrganizationResponse) => void;

    onPageChange: (page: number) => void;

    onPageSizeChange: (size: number) => void;

    onResetFilters: () => void;

}


// ==================================================
// MAIN COMPONENT
// ==================================================

export default function AtlasOrganizationsTable({

    data,

    page,

    pageSize,

    isLoading = false,

    isFetching = false,

    isSyncingAll = false,

    syncingOrganizationId,

    deletingOrganizationId,

    hideAccountColumn = false,

    hasFilters = false,

    onView,

    onSync,

    onDelete,

    onPageChange,

    onPageSizeChange,

    onResetFilters,

}: AtlasOrganizationsTableProps) {

    const organizations = data?.content ?? [];

    const totalElements = data?.totalElements ?? 0;

    const totalPages = data?.totalPages ?? 0;

    const columnCount = hideAccountColumn ? 6 : 7;


    const firstItem = organizations.length > 0
        ? page * pageSize + 1
        : 0;


    const lastItem = organizations.length > 0
        ? Math.min(
            page * pageSize + organizations.length,
            totalElements,
        )
        : 0;


    const operationInProgress =

        isSyncingAll

        || Boolean(syncingOrganizationId)

        || Boolean(deletingOrganizationId);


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
                                Organization Name
                            </TableHead>

                            {!hideAccountColumn && (

                                <TableHead className="min-w-36">
                                    Account
                                </TableHead>

                            )}

                            <TableHead>
                                Status
                            </TableHead>

                            <TableHead>
                                Sync Status
                            </TableHead>

                            <TableHead>
                                Last Synced
                            </TableHead>

                            <TableHead>
                                Created At
                            </TableHead>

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

                        ) : organizations.length === 0 ? (

                            <TableRow>

                                <TableCell
                                    colSpan={columnCount}
                                    className="p-4"
                                >

                                    <AtlasEmptyState
                                        icon={Building2}
                                        title={
                                            hasFilters
                                                ? "No matching organizations"
                                                : "No Atlas organizations"
                                        }
                                        description={
                                            hasFilters
                                                ? "Try changing your search or filters."
                                                : "Synchronize your Atlas accounts to import accessible organizations."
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

                            organizations.map(organization => {

                                const isSyncing =

                                    syncingOrganizationId
                                        === organization.id

                                    || organization.syncStatus
                                        === "SYNCING";


                                const isDeleting =

                                    deletingOrganizationId
                                        === organization.id;


                                return (

                                    <TableRow key={organization.id}>

                                        {/* Organization Name */}

                                        <TableCell>

                                            <div className="space-y-1">

                                                <button
                                                    type="button"
                                                    className="inline-flex items-center gap-1 text-left font-medium hover:text-primary hover:underline"
                                                    onClick={() =>
                                                        onView(organization)
                                                    }
                                                >

                                                    {organization.organizationName}

                                                    <ArrowUpRight className="size-3 text-muted-foreground" />

                                                </button>

                                                <AtlasCopyableId
                                                    value={organization.organizationId}
                                                    label="Atlas Organization ID"
                                                    maxLength={16}
                                                />

                                                {organization.description && (

                                                    <p
                                                        title={organization.description}
                                                        className="max-w-56 truncate text-xs text-muted-foreground"
                                                    >
                                                        {organization.description}
                                                    </p>

                                                )}

                                            </div>

                                        </TableCell>


                                        {/* Parent Account */}

                                        {!hideAccountColumn && (

                                            <TableCell>

                                                <AccountNameCell
                                                    accountId={organization.accountId}
                                                />

                                            </TableCell>

                                        )}


                                        {/* Resource Status */}

                                        <TableCell>

                                            <AtlasResourceStatusBadge
                                                status={organization.resourceStatus}
                                            />

                                        </TableCell>


                                        {/* Sync Status */}

                                        <TableCell>

                                            <AtlasSyncStatusBadge
                                                status={
                                                    isSyncing
                                                        ? "SYNCING"
                                                        : organization.syncStatus
                                                }
                                            />

                                        </TableCell>


                                        {/* Last Synced */}

                                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">

                                            {formatAtlasDateTime(
                                                organization.syncedAt,
                                            )}

                                        </TableCell>


                                        {/* Created At */}

                                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">

                                            {formatAtlasDateTime(
                                                organization.createdAt,
                                            )}

                                        </TableCell>


                                        {/* Actions */}

                                        <TableCell className="text-right">

                                            <AtlasResourceActions
                                                onView={() =>
                                                    onView(organization)
                                                }
                                                onSync={() =>
                                                    onSync(organization)
                                                }
                                                onDelete={() =>
                                                    onDelete(organization)
                                                }
                                                isSyncing={isSyncing}
                                                isDeleting={isDeleting}
                                                syncDisabled={
                                                    operationInProgress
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

                    Showing{" "}

                    {formatAtlasNumber(firstItem)}

                    {" – "}

                    {formatAtlasNumber(lastItem)}

                    {" of "}

                    {formatAtlasNumber(totalElements)}

                    {" organizations"}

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