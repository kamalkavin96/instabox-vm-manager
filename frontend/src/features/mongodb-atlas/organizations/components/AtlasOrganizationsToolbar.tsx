import {
    useState,
    useEffect,
} from "react";

import {
    Search,
    X,
    FilterX,
    ChevronLeft,
    ChevronRight,
    Loader2,
    Check,
    ChevronsUpDown,
} from "lucide-react";

import { skipToken } from "@reduxjs/toolkit/query";

import {
    Input,
} from "@/components/ui/input";

import {
    Button,
} from "@/components/ui/button";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";

import {
    useGetAtlasAccountsQuery,
    useGetAtlasAccountQuery,
} from "../../accounts/api/atlasAccountApi";

import type {
    AtlasResourceStatus,
    AtlasSyncStatus,
} from "../../common/types/atlas.enums";

import {
    formatAtlasEnum,
} from "../../common/utils/atlasFormat.utils";


// ==================================================
// FILTER TYPES
// ==================================================

export type AtlasOrganizationStatusFilter =
    AtlasResourceStatus | "ALL";

export type AtlasOrganizationSyncFilter =
    AtlasSyncStatus | "ALL";


// ==================================================
// ACCOUNT SELECTOR
// ==================================================

interface AccountSelectorProps {
    value: string;
    onChange: (value: string) => void;
}


function AccountSelector({
    value,
    onChange,
}: AccountSelectorProps) {

    const [open, setOpen] = useState(false);

    const [search, setSearch] = useState("");

    const [debouncedSearch, setDebouncedSearch] =
        useState("");

    const [page, setPage] = useState(0);

    const pageSize = 10;


    useEffect(() => {

        const timeout = setTimeout(() => {

            setDebouncedSearch(search.trim());

            setPage(0);

        }, 300);

        return () => clearTimeout(timeout);

    }, [search]);


    const {
        currentData,
        isFetching,
        isError,
        refetch,
    } = useGetAtlasAccountsQuery(
        {
            page,
            size: pageSize,
            search: debouncedSearch || undefined,
            sortBy: "accountName",
            sortDirection: "asc",
        },
        {
            skip: !open,
        },
    );


    const {
        currentData: selectedAccount,
    } = useGetAtlasAccountQuery(
        value === "ALL" ? skipToken : value,
    );


    const accounts = currentData?.content ?? [];

    const totalPages = currentData?.totalPages ?? 0;


    const selectAccount = (accountId: string) => {

        onChange(accountId);

        setOpen(false);

        setSearch("");

        setDebouncedSearch("");

        setPage(0);

    };


    return (

        <Popover
            open={open}
            onOpenChange={setOpen}
        >

            <PopoverTrigger asChild>

                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    aria-label="Filter Atlas account"
                    className="w-full justify-between sm:w-56"
                >

                    <span className="truncate">

                        {value === "ALL"
                            ? "All Accounts"
                            : selectedAccount?.accountName
                                ?? value}

                    </span>

                    <ChevronsUpDown className="size-4 shrink-0 opacity-50" />

                </Button>

            </PopoverTrigger>


            <PopoverContent
                align="start"
                className="w-72 space-y-3 p-3"
            >

                <Input
                    value={search}
                    placeholder="Search accounts..."
                    aria-label="Search account selector"
                    onChange={event =>
                        setSearch(event.target.value)
                    }
                />


                <Button
                    variant="ghost"
                    className="w-full justify-start"
                    onClick={() => selectAccount("ALL")}
                >

                    <Check
                        className={`mr-2 size-4 ${
                            value === "ALL"
                                ? "opacity-100"
                                : "opacity-0"
                        }`}
                    />

                    All Accounts

                </Button>


                <div className="max-h-64 space-y-1 overflow-y-auto">

                    {isFetching ? (

                        <div className="flex justify-center p-4">

                            <Loader2 className="size-5 animate-spin" />

                        </div>

                    ) : isError ? (

                        <div className="space-y-2 p-2 text-center">

                            <p className="text-xs text-destructive">
                                Unable to load accounts.
                            </p>

                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => void refetch()}
                            >
                                Retry
                            </Button>

                        </div>

                    ) : accounts.length === 0 ? (

                        <p className="p-3 text-center text-xs text-muted-foreground">
                            No accounts found.
                        </p>

                    ) : (

                        accounts.map(account => (

                            <Button
                                key={account.id}
                                variant="ghost"
                                className="w-full justify-start"
                                onClick={() =>
                                    selectAccount(account.id)
                                }
                            >

                                <Check
                                    className={`mr-2 size-4 shrink-0 ${
                                        value === account.id
                                            ? "opacity-100"
                                            : "opacity-0"
                                    }`}
                                />

                                <span className="truncate">
                                    {account.accountName}
                                </span>

                            </Button>

                        ))

                    )}

                </div>


                {totalPages > 1 && (

                    <div className="flex items-center justify-between border-t pt-2">

                        <Button
                            variant="outline"
                            size="icon"
                            className="size-7"
                            aria-label="Previous account page"
                            disabled={page === 0 || isFetching}
                            onClick={() => setPage(page - 1)}
                        >
                            <ChevronLeft className="size-4" />
                        </Button>

                        <span className="text-xs text-muted-foreground">
                            {page + 1} / {totalPages}
                        </span>

                        <Button
                            variant="outline"
                            size="icon"
                            className="size-7"
                            aria-label="Next account page"
                            disabled={
                                page + 1 >= totalPages
                                || isFetching
                            }
                            onClick={() => setPage(page + 1)}
                        >
                            <ChevronRight className="size-4" />
                        </Button>

                    </div>

                )}

            </PopoverContent>

        </Popover>

    );

}


// ==================================================
// TOOLBAR PROPS
// ==================================================

interface AtlasOrganizationsToolbarProps {

    search: string;

    accountId: string;

    resourceStatus: AtlasOrganizationStatusFilter;

    syncStatus: AtlasOrganizationSyncFilter;

    hideAccountFilter?: boolean;

    onSearchChange: (value: string) => void;

    onAccountChange: (value: string) => void;

    onResourceStatusChange: (
        value: AtlasOrganizationStatusFilter,
    ) => void;

    onSyncStatusChange: (
        value: AtlasOrganizationSyncFilter,
    ) => void;

    onReset: () => void;

}


const RESOURCE_STATUSES: AtlasResourceStatus[] = [
    "ACTIVE",
    "UNAVAILABLE",
    "UNKNOWN",
];


const SYNC_STATUSES: AtlasSyncStatus[] = [
    "PENDING",
    "SYNCING",
    "SUCCESS",
    "PARTIAL_SUCCESS",
    "FAILED",
];


// ==================================================
// TOOLBAR
// ==================================================

export default function AtlasOrganizationsToolbar({

    search,

    accountId,

    resourceStatus,

    syncStatus,

    hideAccountFilter = false,

    onSearchChange,

    onAccountChange,

    onResourceStatusChange,

    onSyncStatusChange,

    onReset,

}: AtlasOrganizationsToolbarProps) {

    const hasFilters =

        Boolean(search)

        || (!hideAccountFilter && accountId !== "ALL")

        || resourceStatus !== "ALL"

        || syncStatus !== "ALL";


    return (

        <div className="flex flex-wrap items-center gap-3">

            {/* Search */}

            <div className="relative min-w-48 flex-1">

                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                    value={search}
                    placeholder="Search organizations..."
                    aria-label="Search organizations"
                    className="pl-9 pr-9"
                    onChange={event =>
                        onSearchChange(event.target.value)
                    }
                />

                {search && (

                    <Button
                        variant="ghost"
                        size="icon"
                        className="absolute right-0 top-0 h-full w-9"
                        aria-label="Clear search"
                        onClick={() => onSearchChange("")}
                    >
                        <X className="size-4" />
                    </Button>

                )}

            </div>


            {/* Account Filter */}

            {!hideAccountFilter && (

                <AccountSelector
                    value={accountId}
                    onChange={onAccountChange}
                />

            )}


            {/* Resource Status */}

            <Select
                value={resourceStatus}
                onValueChange={value =>
                    onResourceStatusChange(
                        value as AtlasOrganizationStatusFilter,
                    )
                }
            >

                <SelectTrigger
                    className="w-full sm:w-44"
                    aria-label="Resource status"
                >
                    <SelectValue />
                </SelectTrigger>

                <SelectContent>

                    <SelectItem value="ALL">
                        All Statuses
                    </SelectItem>

                    {RESOURCE_STATUSES.map(status => (

                        <SelectItem
                            key={status}
                            value={status}
                        >
                            {formatAtlasEnum(status)}
                        </SelectItem>

                    ))}

                </SelectContent>

            </Select>


            {/* Sync Status */}

            <Select
                value={syncStatus}
                onValueChange={value =>
                    onSyncStatusChange(
                        value as AtlasOrganizationSyncFilter,
                    )
                }
            >

                <SelectTrigger
                    className="w-full sm:w-44"
                    aria-label="Synchronization status"
                >
                    <SelectValue />
                </SelectTrigger>

                <SelectContent>

                    <SelectItem value="ALL">
                        All Sync Statuses
                    </SelectItem>

                    {SYNC_STATUSES.map(status => (

                        <SelectItem
                            key={status}
                            value={status}
                        >

                            {status === "SUCCESS"
                                ? "Synced"
                                : status === "PARTIAL_SUCCESS"
                                    ? "Partially Synced"
                                    : formatAtlasEnum(status)}

                        </SelectItem>

                    ))}

                </SelectContent>

            </Select>


            {/* Reset */}

            {hasFilters && (

                <Button
                    variant="ghost"
                    onClick={onReset}
                >

                    <FilterX className="mr-2 size-4" />

                    Reset

                </Button>

            )}

        </div>

    );

}