import {
    Filter,
    X,
} from "lucide-react";

import {
    AppTableToolbar,
} from "@/components/common/AppTableToolbar";

import { Button } from "@/components/ui/button";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import type {
    useAtlasAccountsPage,
} from "../hooks/useAtlasAccountsPage";


// =============================================================
// TYPES
// =============================================================

type AccountsPageState =
    ReturnType<typeof useAtlasAccountsPage>;

interface AtlasAccountsToolbarProps {

    search: string;

    authType: AccountsPageState["authType"];

    status: AccountsPageState["status"];

    syncStatus: AccountsPageState["syncStatus"];

    enabled: AccountsPageState["enabled"];

    hasFilters?: boolean;

    isRefreshing?: boolean;

    onSearchChange: (value: string) => void;

    onAuthTypeChange:
        AccountsPageState["handleAuthTypeChange"];

    onStatusChange:
        AccountsPageState["handleStatusChange"];

    onSyncStatusChange:
        AccountsPageState["handleSyncStatusChange"];

    onEnabledChange:
        AccountsPageState["handleEnabledChange"];

    onRefresh: () => void;

    onReset: () => void;

}


interface FilterOption {

    value: string;

    label: string;

}


// =============================================================
// FILTER SELECT
// =============================================================

interface FilterSelectProps {

    label: string;

    value: string;

    options: FilterOption[];

    onChange: (value: string) => void;

}


function FilterSelect({
    label,
    value,
    options,
    onChange,
}: FilterSelectProps) {

    return (

        <Select

            value={value}

            onValueChange={onChange}

        >

            <SelectTrigger
                aria-label={label}
                className="h-8 w-full text-xs sm:w-[155px]"
            >

                <SelectValue placeholder={label} />

            </SelectTrigger>


            <SelectContent>

                {options.map(option => (

                    <SelectItem

                        key={option.value}

                        value={option.value}

                    >

                        {option.label}

                    </SelectItem>

                ))}

            </SelectContent>

        </Select>

    );

}


// =============================================================
// FILTER OPTIONS
// =============================================================

const AUTH_TYPE_OPTIONS: FilterOption[] = [

    { value: "ALL", label: "All Auth Types" },

    { value: "API_KEY", label: "API Key" },

    { value: "SERVICE_ACCOUNT", label: "Service Account" },

];


const STATUS_OPTIONS: FilterOption[] = [

    { value: "ALL", label: "All Statuses" },

    { value: "ACTIVE", label: "Active" },

    { value: "PENDING", label: "Pending" },

    { value: "INVALID_CREDENTIALS", label: "Invalid Credentials" },

    { value: "ACCESS_DENIED", label: "Access Denied" },

    { value: "DISABLED", label: "Disabled" },

    { value: "ERROR", label: "Error" },

];


const SYNC_STATUS_OPTIONS: FilterOption[] = [

    { value: "ALL", label: "All Sync Statuses" },

    { value: "PENDING", label: "Pending" },

    { value: "SYNCING", label: "Synchronizing" },

    { value: "SUCCESS", label: "Synced" },

    { value: "PARTIAL_SUCCESS", label: "Partially Synced" },

    { value: "FAILED", label: "Failed" },

];


const ENABLED_OPTIONS: FilterOption[] = [

    { value: "ALL", label: "All Accounts" },

    { value: "true", label: "Enabled" },

    { value: "false", label: "Disabled" },

];


// =============================================================
// ACCOUNT TOOLBAR
// =============================================================

export default function AtlasAccountsToolbar({
    search,
    authType,
    status,
    syncStatus,
    enabled,
    hasFilters = false,
    isRefreshing = false,
    onSearchChange,
    onAuthTypeChange,
    onStatusChange,
    onSyncStatusChange,
    onEnabledChange,
    onRefresh,
    onReset,
}: AtlasAccountsToolbarProps) {

    return (

        <div className="space-y-3">


            {/* SEARCH AND REFRESH */}

            <AppTableToolbar

                search={search}

                onSearchChange={onSearchChange}

                searchPlaceholder="Search Atlas accounts..."

                onRefresh={onRefresh}

                isRefreshing={isRefreshing}

            />


            {/* RESOURCE FILTERS */}

            <div className="
                flex flex-wrap items-center gap-2
            ">

                <div className="
                    flex items-center gap-1.5
                    text-xs font-medium
                    text-muted-foreground
                ">

                    <Filter className="size-3.5" />

                    Filters

                </div>


                <FilterSelect

                    label="Authentication type"

                    value={String(authType ?? "ALL")}

                    options={AUTH_TYPE_OPTIONS}

                    onChange={value => {

                        onAuthTypeChange(
                            value as Parameters<
                                typeof onAuthTypeChange
                            >[0],
                        );

                    }}

                />


                <FilterSelect

                    label="Account status"

                    value={String(status ?? "ALL")}

                    options={STATUS_OPTIONS}

                    onChange={value => {

                        onStatusChange(
                            value as Parameters<
                                typeof onStatusChange
                            >[0],
                        );

                    }}

                />


                <FilterSelect

                    label="Synchronization status"

                    value={String(syncStatus ?? "ALL")}

                    options={SYNC_STATUS_OPTIONS}

                    onChange={value => {

                        onSyncStatusChange(
                            value as Parameters<
                                typeof onSyncStatusChange
                            >[0],
                        );

                    }}

                />


                <FilterSelect

                    label="Account availability"

                    value={String(enabled ?? "ALL")}

                    options={ENABLED_OPTIONS}

                    onChange={value => {

                        onEnabledChange(
                            value as Parameters<
                                typeof onEnabledChange
                            >[0],
                        );

                    }}

                />


                {hasFilters && (

                    <Button

                        variant="ghost"

                        size="sm"

                        className="h-8 text-xs"

                        onClick={onReset}

                    >

                        <X className="size-3.5" />

                        Reset Filters

                    </Button>

                )}

            </div>

        </div>

    );

}
