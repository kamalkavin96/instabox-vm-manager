import {
    useEffect,
    useState,
} from "react";

import {
    Search,
    X,
    FilterX,
    Check,
    ChevronsUpDown,
    ChevronLeft,
    ChevronRight,
    Loader2,
} from "lucide-react";

import { skipToken } from "@reduxjs/toolkit/query";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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

import {
    useGetAtlasOrganizationsQuery,
    useGetAtlasOrganizationQuery,
} from "../../organizations/api/atlasOrganizationApi";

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

export type AtlasProjectStatusFilter =
    AtlasResourceStatus | "ALL";

export type AtlasProjectSyncFilter =
    AtlasSyncStatus | "ALL";


// ==================================================
// RESOURCE SELECTOR TYPES
// ==================================================

interface ResourceOption {
    id: string;
    name: string;
}

interface ResourceSelectorProps {
    value: string;
    selectedName?: string;
    allLabel: string;
    searchPlaceholder: string;
    options: ResourceOption[];
    open: boolean;
    search: string;
    page: number;
    totalPages: number;
    isFetching: boolean;
    isError: boolean;
    disabled?: boolean;
    onOpenChange: (open: boolean) => void;
    onSearchChange: (value: string) => void;
    onPageChange: (page: number) => void;
    onChange: (value: string) => void;
    onRetry: () => void;
}


// ==================================================
// SELECTOR STATE
// ==================================================

function useSelectorState() {

    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] =
        useState("");
    const [page, setPage] = useState(0);

    useEffect(() => {
        if (search.trim() === debouncedSearch) {
            return;
        }

        const timeout = setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPage(0);
        }, 300);

        return () => clearTimeout(timeout);
    }, [search, debouncedSearch]);

    const reset = () => {
        setOpen(false);
        setSearch("");
        setDebouncedSearch("");
        setPage(0);
    };

    return {
        open,
        setOpen,
        search,
        setSearch,
        debouncedSearch,
        page,
        setPage,
        reset,
    };
}


// ==================================================
// REUSABLE RESOURCE SELECTOR
// ==================================================

function ResourceSelector({
    value,
    selectedName,
    allLabel,
    searchPlaceholder,
    options,
    open,
    search,
    page,
    totalPages,
    isFetching,
    isError,
    disabled = false,
    onOpenChange,
    onSearchChange,
    onPageChange,
    onChange,
    onRetry,
}: ResourceSelectorProps) {

    return (
        <Popover
            open={open && !disabled}
            onOpenChange={onOpenChange}
        >
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    disabled={disabled}
                    aria-expanded={open && !disabled}
                    aria-label={allLabel}
                    className="w-full justify-between sm:w-52"
                >
                    <span className="truncate">
                        {value === "ALL"
                            ? allLabel
                            : selectedName ?? value}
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
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    onChange={event =>
                        onSearchChange(event.target.value)
                    }
                />

                <Button
                    variant="ghost"
                    className="w-full justify-start"
                    onClick={() => onChange("ALL")}
                >
                    <Check
                        className={`mr-2 size-4 ${
                            value === "ALL"
                                ? "opacity-100"
                                : "opacity-0"
                        }`}
                    />
                    {allLabel}
                </Button>

                <div className="max-h-64 space-y-1 overflow-y-auto">

                    {isFetching ? (
                        <div className="flex justify-center p-4">
                            <Loader2 className="size-5 animate-spin" />
                        </div>
                    ) : isError ? (
                        <div className="space-y-2 p-3 text-center">
                            <p className="text-xs text-destructive">
                                Unable to load resources.
                            </p>

                            <Button
                                size="sm"
                                variant="outline"
                                onClick={onRetry}
                            >
                                Retry
                            </Button>
                        </div>
                    ) : options.length === 0 ? (
                        <p className="p-3 text-center text-xs text-muted-foreground">
                            No resources found.
                        </p>
                    ) : (
                        options.map(option => (
                            <Button
                                key={option.id}
                                variant="ghost"
                                className="w-full justify-start"
                                onClick={() => onChange(option.id)}
                            >
                                <Check
                                    className={`mr-2 size-4 shrink-0 ${
                                        value === option.id
                                            ? "opacity-100"
                                            : "opacity-0"
                                    }`}
                                />

                                <span className="truncate">
                                    {option.name}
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
                            aria-label="Previous selector page"
                            disabled={page === 0 || isFetching}
                            onClick={() => onPageChange(page - 1)}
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
                            aria-label="Next selector page"
                            disabled={
                                page + 1 >= totalPages
                                || isFetching
                            }
                            onClick={() => onPageChange(page + 1)}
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
// ACCOUNT SELECTOR
// ==================================================

interface AccountSelectorProps {
    value: string;
    disabled?: boolean;
    onChange: (value: string) => void;
}

function AccountSelector({
    value,
    disabled,
    onChange,
}: AccountSelectorProps) {

    const state = useSelectorState();

    const {
        currentData,
        isFetching,
        isError,
        refetch,
    } = useGetAtlasAccountsQuery(
        {
            page: state.page,
            size: 10,
            search: state.debouncedSearch || undefined,
            sortBy: "accountName",
            sortDirection: "asc",
        },
        {
            skip: !state.open || Boolean(disabled),
        },
    );

    const { currentData: selectedAccount } =
        useGetAtlasAccountQuery(
            value === "ALL" ? skipToken : value,
        );

    const options = (currentData?.content ?? []).map(
        account => ({
            id: account.id,
            name: account.accountName,
        }),
    );

    return (
        <ResourceSelector
            value={value}
            selectedName={selectedAccount?.accountName}
            allLabel="All Accounts"
            searchPlaceholder="Search accounts..."
            options={options}
            open={state.open}
            search={state.search}
            page={state.page}
            totalPages={currentData?.totalPages ?? 0}
            isFetching={isFetching}
            isError={isError}
            disabled={disabled}
            onOpenChange={state.setOpen}
            onSearchChange={state.setSearch}
            onPageChange={state.setPage}
            onRetry={() => void refetch()}
            onChange={nextValue => {
                onChange(nextValue);
                state.reset();
            }}
        />
    );
}


// ==================================================
// ORGANIZATION SELECTOR
// ==================================================

interface OrganizationSelectorProps {
    value: string;
    accountId: string;
    disabled?: boolean;
    onChange: (value: string) => void;
}

function OrganizationSelector({
    value,
    accountId,
    disabled,
    onChange,
}: OrganizationSelectorProps) {

    const state = useSelectorState();

    const {
        currentData,
        isFetching,
        isError,
        refetch,
    } = useGetAtlasOrganizationsQuery(
        {
            accountId:
                accountId === "ALL"
                    ? undefined
                    : accountId,
            page: state.page,
            size: 10,
            search: state.debouncedSearch || undefined,
            sortBy: "organizationName",
            sortDirection: "asc",
        },
        {
            skip: !state.open || Boolean(disabled),
        },
    );

    const { currentData: selectedOrganization } =
        useGetAtlasOrganizationQuery(
            value === "ALL" ? skipToken : value,
        );

    const options = (currentData?.content ?? []).map(
        organization => ({
            id: organization.id,
            name: organization.organizationName,
        }),
    );

    return (
        <ResourceSelector
            value={value}
            selectedName={
                selectedOrganization?.organizationName
            }
            allLabel="All Organizations"
            searchPlaceholder="Search organizations..."
            options={options}
            open={state.open}
            search={state.search}
            page={state.page}
            totalPages={currentData?.totalPages ?? 0}
            isFetching={isFetching}
            isError={isError}
            disabled={disabled}
            onOpenChange={state.setOpen}
            onSearchChange={state.setSearch}
            onPageChange={state.setPage}
            onRetry={() => void refetch()}
            onChange={nextValue => {
                onChange(nextValue);
                state.reset();
            }}
        />
    );
}


// ==================================================
// TOOLBAR PROPS
// ==================================================

interface AtlasProjectsToolbarProps {
    search: string;
    accountId: string;
    organizationId: string;
    resourceStatus: AtlasProjectStatusFilter;
    syncStatus: AtlasProjectSyncFilter;
    hideAccountFilter?: boolean;
    hideOrganizationFilter?: boolean;
    scopeDisabled?: boolean;
    onSearchChange: (value: string) => void;
    onAccountChange: (value: string) => void;
    onOrganizationChange: (value: string) => void;
    onResourceStatusChange: (
        value: AtlasProjectStatusFilter,
    ) => void;
    onSyncStatusChange: (
        value: AtlasProjectSyncFilter,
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
// MAIN TOOLBAR
// ==================================================

export default function AtlasProjectsToolbar({
    search,
    accountId,
    organizationId,
    resourceStatus,
    syncStatus,
    hideAccountFilter = false,
    hideOrganizationFilter = false,
    scopeDisabled = false,
    onSearchChange,
    onAccountChange,
    onOrganizationChange,
    onResourceStatusChange,
    onSyncStatusChange,
    onReset,
}: AtlasProjectsToolbarProps) {

    const hasFilters =
        Boolean(search)
        || (!hideAccountFilter && accountId !== "ALL")
        || (
            !hideOrganizationFilter
            && organizationId !== "ALL"
        )
        || resourceStatus !== "ALL"
        || syncStatus !== "ALL";

    return (
        <div className="flex flex-wrap items-center gap-3">

            {/* Search */}

            <div className="relative min-w-48 flex-1">

                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                    value={search}
                    placeholder="Search projects..."
                    aria-label="Search projects"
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
                    disabled={scopeDisabled}
                    onChange={onAccountChange}
                />
            )}

            {/* Organization Filter */}

            {!hideOrganizationFilter && (
                <OrganizationSelector
                    key={accountId}
                    value={organizationId}
                    accountId={accountId}
                    disabled={scopeDisabled}
                    onChange={onOrganizationChange}
                />
            )}

            {/* Resource Status */}

            <Select
                value={resourceStatus}
                onValueChange={value =>
                    onResourceStatusChange(
                        value as AtlasProjectStatusFilter,
                    )
                }
            >
                <SelectTrigger
                    className="w-full sm:w-40"
                    aria-label="Resource status"
                >
                    <SelectValue />
                </SelectTrigger>

                <SelectContent>

                    <SelectItem value="ALL">
                        All Statuses
                    </SelectItem>

                    {RESOURCE_STATUSES.map(status => (
                        <SelectItem key={status} value={status}>
                            {formatAtlasEnum(status)}
                        </SelectItem>
                    ))}

                </SelectContent>
            </Select>

            {/* Synchronization Status */}

            <Select
                value={syncStatus}
                onValueChange={value =>
                    onSyncStatusChange(
                        value as AtlasProjectSyncFilter,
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
                        <SelectItem key={status} value={status}>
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
                    disabled={scopeDisabled}
                    onClick={onReset}
                >
                    <FilterX className="mr-2 size-4" />
                    Reset
                </Button>
            )}

        </div>
    );
}