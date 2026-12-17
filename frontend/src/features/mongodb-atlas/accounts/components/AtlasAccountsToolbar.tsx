import {
    Search,
    X,
    FilterX,
} from "lucide-react";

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

import type {
    AtlasAuthType,
    AtlasAccountStatus,
    AtlasSyncStatus,
} from "../../common/types/atlas.enums";


export type AtlasAuthTypeFilter =
    AtlasAuthType | "ALL";

export type AtlasAccountStatusFilter =
    AtlasAccountStatus | "ALL";

export type AtlasSyncStatusFilter =
    AtlasSyncStatus | "ALL";

export type AtlasEnabledFilter =
    "ALL" | "ENABLED" | "DISABLED";


interface AtlasAccountsToolbarProps {

    search: string;

    authType: AtlasAuthTypeFilter;

    status: AtlasAccountStatusFilter;

    syncStatus: AtlasSyncStatusFilter;

    enabled: AtlasEnabledFilter;

    onSearchChange: (value: string) => void;

    onAuthTypeChange: (value: AtlasAuthTypeFilter) => void;

    onStatusChange: (value: AtlasAccountStatusFilter) => void;

    onSyncStatusChange: (value: AtlasSyncStatusFilter) => void;

    onEnabledChange: (value: AtlasEnabledFilter) => void;

    onReset: () => void;

}


export default function AtlasAccountsToolbar({

    search,

    authType,

    status,

    syncStatus,

    enabled,

    onSearchChange,

    onAuthTypeChange,

    onStatusChange,

    onSyncStatusChange,

    onEnabledChange,

    onReset,

}: AtlasAccountsToolbarProps) {

    const hasFilters =

        Boolean(search)

        || authType !== "ALL"

        || status !== "ALL"

        || syncStatus !== "ALL"

        || enabled !== "ALL";


    return (

        <div className="flex flex-wrap items-center gap-3">

            {/* Search */}

            <div className="relative min-w-48 flex-1">

                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                <Input

                    value={search}

                    placeholder="Search accounts..."

                    aria-label="Search Atlas accounts"

                    className="pl-9 pr-9"

                    onChange={event =>

                        onSearchChange(event.target.value)

                    }

                />

                {search && (

                    <Button

                        type="button"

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


            {/* Authentication Filter */}

            <Select

                value={authType}

                onValueChange={value =>

                    onAuthTypeChange(
                        value as AtlasAuthTypeFilter,
                    )

                }

            >

                <SelectTrigger

                    className="w-full sm:w-44"

                    aria-label="Filter authentication type"

                >

                    <SelectValue />

                </SelectTrigger>

                <SelectContent>

                    <SelectItem value="ALL">

                        All Auth Types

                    </SelectItem>

                    <SelectItem value="API_KEY">

                        API Key

                    </SelectItem>

                    <SelectItem value="SERVICE_ACCOUNT">

                        Service Account

                    </SelectItem>

                </SelectContent>

            </Select>


            {/* Account Status Filter */}

            <Select

                value={status}

                onValueChange={value =>

                    onStatusChange(
                        value as AtlasAccountStatusFilter,
                    )

                }

            >

                <SelectTrigger

                    className="w-full sm:w-44"

                    aria-label="Filter account status"

                >

                    <SelectValue />

                </SelectTrigger>

                <SelectContent>

                    <SelectItem value="ALL">

                        All Statuses

                    </SelectItem>

                    <SelectItem value="ACTIVE">

                        Active

                    </SelectItem>

                    <SelectItem value="PENDING">

                        Pending

                    </SelectItem>

                    <SelectItem value="INVALID_CREDENTIALS">

                        Invalid Credentials

                    </SelectItem>

                    <SelectItem value="ACCESS_DENIED">

                        Access Denied

                    </SelectItem>

                    <SelectItem value="DISABLED">

                        Disabled

                    </SelectItem>

                    <SelectItem value="ERROR">

                        Error

                    </SelectItem>

                </SelectContent>

            </Select>


            {/* Synchronization Filter */}

            <Select

                value={syncStatus}

                onValueChange={value =>

                    onSyncStatusChange(
                        value as AtlasSyncStatusFilter,
                    )

                }

            >

                <SelectTrigger

                    className="w-full sm:w-44"

                    aria-label="Filter synchronization status"

                >

                    <SelectValue />

                </SelectTrigger>

                <SelectContent>

                    <SelectItem value="ALL">

                        All Sync Statuses

                    </SelectItem>

                    <SelectItem value="SUCCESS">

                        Synced

                    </SelectItem>

                    <SelectItem value="PENDING">

                        Pending

                    </SelectItem>

                    <SelectItem value="SYNCING">

                        Syncing

                    </SelectItem>

                    <SelectItem value="PARTIAL_SUCCESS">

                        Partially Synced

                    </SelectItem>

                    <SelectItem value="FAILED">

                        Failed

                    </SelectItem>

                </SelectContent>

            </Select>


            {/* Enabled Filter */}

            <Select

                value={enabled}

                onValueChange={value =>

                    onEnabledChange(
                        value as AtlasEnabledFilter,
                    )

                }

            >

                <SelectTrigger

                    className="w-full sm:w-36"

                    aria-label="Filter enabled accounts"

                >

                    <SelectValue />

                </SelectTrigger>

                <SelectContent>

                    <SelectItem value="ALL">

                        All Accounts

                    </SelectItem>

                    <SelectItem value="ENABLED">

                        Enabled

                    </SelectItem>

                    <SelectItem value="DISABLED">

                        Disabled

                    </SelectItem>

                </SelectContent>

            </Select>


            {/* Reset Filters */}

            {hasFilters && (

                <Button

                    type="button"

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