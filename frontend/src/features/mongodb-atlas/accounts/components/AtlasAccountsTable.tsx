import {
    KeyRound,
    ArrowUpRight,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
} from "lucide-react";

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

import AtlasAccountStatusBadge
    from "../../common/components/AtlasAccountStatusBadge";

import AtlasSyncStatusBadge
    from "../../common/components/AtlasSyncStatusBadge";

import AtlasAuthTypeBadge
    from "../../common/components/AtlasAuthTypeBadge";

import AtlasCopyableId
    from "../../common/components/AtlasCopyableId";

import AtlasResourceActions
    from "../../common/components/AtlasResourceActions";

import AtlasEmptyState
    from "../../common/components/AtlasEmptyState";

import {
    formatAtlasDateTime,
    formatAtlasNumber,
} from "../../common/utils/atlasFormat.utils";

import {
    ATLAS_PAGE_SIZE_OPTIONS,
} from "../../common/constants/atlas.constants";

import type {

    AtlasAccountResponse,

    AtlasAccountPageResponse,

} from "../types/atlasAccount.types";


// ==================================================
// COMPONENT PROPS
// ==================================================

interface AtlasAccountsTableProps {

    data?: AtlasAccountPageResponse;

    page: number;

    pageSize: number;

    isLoading?: boolean;

    isFetching?: boolean;

    isSyncingAll?: boolean;

    syncingAccountId?: string | null;

    deletingAccountId?: string | null;

    hasFilters?: boolean;

    onView: (account: AtlasAccountResponse) => void;

    onSync: (account: AtlasAccountResponse) => void;

    onDelete: (account: AtlasAccountResponse) => void;

    onPageChange: (page: number) => void;

    onPageSizeChange: (size: number) => void;

    onAddAccount: () => void;

    onResetFilters: () => void;

}


// ==================================================
// LOADING SKELETON
// ==================================================

function AtlasAccountsTableSkeleton() {

    return (

        <>

            {Array.from({ length: 5 }).map((_, index) => (

                <TableRow key={index}>

                    <TableCell>

                        <div className="space-y-2">

                            <Skeleton className="h-4 w-36" />

                            <Skeleton className="h-3 w-24" />

                        </div>

                    </TableCell>

                    {Array.from({ length: 5 }).map(
                        (_, column) => (

                            <TableCell key={column}>

                                <Skeleton className="h-5 w-24" />

                            </TableCell>

                        ),
                    )}

                    <TableCell>

                        <Skeleton className="size-8" />

                    </TableCell>

                </TableRow>

            ))}

        </>

    );

}


// ==================================================
// MAIN COMPONENT
// ==================================================

export default function AtlasAccountsTable({

    data,

    page,

    pageSize,

    isLoading = false,

    isFetching = false,

    isSyncingAll = false,

    syncingAccountId,

    deletingAccountId,

    hasFilters = false,

    onView,

    onSync,

    onDelete,

    onPageChange,

    onPageSizeChange,

    onAddAccount,

    onResetFilters,

}: AtlasAccountsTableProps) {

    const accounts = data?.content ?? [];

    const totalElements = data?.totalElements ?? 0;

    const totalPages = data?.totalPages ?? 0;

    const hasPrevious = page > 0;

    const hasNext = page + 1 < totalPages;


    const firstItem = totalElements === 0

        ? 0

        : page * pageSize + 1;


    const lastItem = Math.min(

        page * pageSize + accounts.length,

        totalElements,

    );


    const operationInProgress =

        isSyncingAll

        || Boolean(syncingAccountId)

        || Boolean(deletingAccountId);


    return (

        <div className="overflow-hidden rounded-lg border">

            {/* Fetching Indicator */}

            {isFetching && !isLoading && (

                <div className="h-0.5 animate-pulse bg-primary" />

            )}


            {/* Table */}

            <div className="overflow-x-auto">

                <Table>

                    <TableHeader>

                        <TableRow className="bg-muted/50">

                            <TableHead className="min-w-56">

                                Account Name

                            </TableHead>

                            <TableHead>

                                Authentication

                            </TableHead>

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

                            <AtlasAccountsTableSkeleton />

                        ) : accounts.length === 0 ? (

                            <TableRow>

                                <TableCell colSpan={7} className="p-4">

                                    <AtlasEmptyState

                                        icon={KeyRound}

                                        title={

                                            hasFilters

                                                ? "No matching accounts"

                                                : "No Atlas accounts"

                                        }

                                        description={

                                            hasFilters

                                                ? "Try changing your search or filter criteria."

                                                : "Add your Atlas credentials to automatically import organizations, projects and clusters."

                                        }

                                        action={

                                            <Button

                                                variant="outline"

                                                onClick={

                                                    hasFilters

                                                        ? onResetFilters

                                                        : onAddAccount

                                                }

                                            >

                                                {hasFilters

                                                    ? "Reset Filters"

                                                    : "Add Account"

                                                }

                                            </Button>

                                        }

                                    />

                                </TableCell>

                            </TableRow>

                        ) : (

                            accounts.map(account => {

                                const isSyncing =

                                    syncingAccountId === account.id

                                    || account.syncStatus === "SYNCING";


                                const isDeleting =

                                    deletingAccountId === account.id;


                                return (

                                    <TableRow key={account.id}>

                                        {/* Account Name */}

                                        <TableCell>

                                            <div className="space-y-1">

                                                <button

                                                    type="button"

                                                    className="inline-flex items-center gap-1 text-left font-medium hover:text-primary hover:underline"

                                                    onClick={() => onView(account)}

                                                >

                                                    {account.accountName}

                                                    <ArrowUpRight className="size-3 text-muted-foreground" />

                                                </button>

                                                <AtlasCopyableId

                                                    value={account.id}

                                                    label="Account ID"

                                                    maxLength={12}

                                                />

                                                {account.description && (

                                                    <p

                                                        title={account.description}

                                                        className="max-w-56 truncate text-xs text-muted-foreground"

                                                    >

                                                        {account.description}

                                                    </p>

                                                )}

                                            </div>

                                        </TableCell>


                                        {/* Authentication */}

                                        <TableCell>

                                            <AtlasAuthTypeBadge

                                                authType={account.authType}

                                            />

                                        </TableCell>


                                        {/* Account Status */}

                                        <TableCell>

                                            <AtlasAccountStatusBadge

                                                status={account.status}

                                                enabled={account.enabled}

                                            />

                                        </TableCell>


                                        {/* Sync Status */}

                                        <TableCell>

                                            <AtlasSyncStatusBadge

                                                status={

                                                    isSyncing

                                                        ? "SYNCING"

                                                        : account.syncStatus

                                                }

                                            />

                                        </TableCell>


                                        {/* Last Synced */}

                                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">

                                            {formatAtlasDateTime(
                                                account.syncedAt,
                                            )}

                                        </TableCell>


                                        {/* Created At */}

                                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">

                                            {formatAtlasDateTime(
                                                account.createdAt,
                                            )}

                                        </TableCell>


                                        {/* Actions */}

                                        <TableCell className="text-right">

                                            <AtlasResourceActions

                                                onView={() => onView(account)}

                                                onSync={() => onSync(account)}

                                                onDelete={() => onDelete(account)}

                                                isSyncing={isSyncing}

                                                isDeleting={isDeleting}

                                                syncDisabled={

                                                    !account.enabled

                                                    || operationInProgress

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

                    <span className="font-medium text-foreground">

                        {formatAtlasNumber(firstItem)}

                    </span>

                    {" – "}

                    <span className="font-medium text-foreground">

                        {formatAtlasNumber(lastItem)}

                    </span>

                    {" of "}

                    <span className="font-medium text-foreground">

                        {formatAtlasNumber(totalElements)}

                    </span>

                    {" accounts"}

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

                            disabled={!hasPrevious || isFetching}

                            onClick={() => onPageChange(0)}

                        >

                            <ChevronsLeft className="size-4" />

                        </Button>

                        <Button

                            variant="outline"

                            size="icon"

                            className="size-8"

                            aria-label="Previous page"

                            disabled={!hasPrevious || isFetching}

                            onClick={() => onPageChange(page - 1)}

                        >

                            <ChevronLeft className="size-4" />

                        </Button>

                        <Button

                            variant="outline"

                            size="icon"

                            className="size-8"

                            aria-label="Next page"

                            disabled={!hasNext || isFetching}

                            onClick={() => onPageChange(page + 1)}

                        >

                            <ChevronRight className="size-4" />

                        </Button>

                        <Button

                            variant="outline"

                            size="icon"

                            className="size-8"

                            aria-label="Last page"

                            disabled={!hasNext || isFetching}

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