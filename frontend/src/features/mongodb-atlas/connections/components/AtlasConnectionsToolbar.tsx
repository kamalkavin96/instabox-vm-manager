import {
    Search,
    RotateCcw,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import type {
    AtlasConnectionType,
    AtlasDatabaseAuthType,
    AtlasConnectionStatus,
} from "../../common/types/atlas.enums";

export type AtlasConnectionTypeFilter =
    AtlasConnectionType | "ALL";

export type AtlasConnectionAuthFilter =
    AtlasDatabaseAuthType | "ALL";

export type AtlasConnectionStatusFilter =
    AtlasConnectionStatus | "ALL";

export type AtlasConnectionDefaultFilter =
    "ALL" | "DEFAULT" | "NON_DEFAULT";

interface AtlasConnectionsToolbarProps {
    search: string;
    connectionType: AtlasConnectionTypeFilter;
    authType: AtlasConnectionAuthFilter;
    status: AtlasConnectionStatusFilter;
    defaultFilter: AtlasConnectionDefaultFilter;
    onSearchChange: (value: string) => void;
    onConnectionTypeChange: (
        value: AtlasConnectionTypeFilter
    ) => void;
    onAuthTypeChange: (
        value: AtlasConnectionAuthFilter
    ) => void;
    onStatusChange: (
        value: AtlasConnectionStatusFilter
    ) => void;
    onDefaultFilterChange: (
        value: AtlasConnectionDefaultFilter
    ) => void;
    onReset: () => void;
}

export default function AtlasConnectionsToolbar({
    search,
    connectionType,
    authType,
    status,
    defaultFilter,
    onSearchChange,
    onConnectionTypeChange,
    onAuthTypeChange,
    onStatusChange,
    onDefaultFilterChange,
    onReset,
}: AtlasConnectionsToolbarProps) {

    return (
        <div className="flex flex-wrap items-center gap-3">

            {/* SEARCH */}

            <div className="relative min-w-56 flex-1">

                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                    aria-label="Search connections"
                    placeholder="Search connections..."
                    value={search}
                    className="pl-9"
                    onChange={event =>
                        onSearchChange(event.target.value)
                    }
                />

            </div>

            {/* CONNECTION TYPE */}

            <Select
                value={connectionType}
                onValueChange={value =>
                    onConnectionTypeChange(
                        value as AtlasConnectionTypeFilter,
                    )
                }
            >

                <SelectTrigger
                    className="w-40"
                    aria-label="Connection type"
                >
                    <SelectValue />
                </SelectTrigger>

                <SelectContent>

                    <SelectItem value="ALL">
                        All Types
                    </SelectItem>

                    <SelectItem value="ATLAS_SRV">
                        Atlas SRV
                    </SelectItem>

                    <SelectItem value="CUSTOM_URI">
                        Custom URI
                    </SelectItem>

                    <SelectItem value="HOST_PORT">
                        Host & Port
                    </SelectItem>

                </SelectContent>

            </Select>

            {/* AUTHENTICATION */}

            <Select
                value={authType}
                onValueChange={value =>
                    onAuthTypeChange(
                        value as AtlasConnectionAuthFilter,
                    )
                }
            >

                <SelectTrigger
                    className="w-48"
                    aria-label="Authentication type"
                >
                    <SelectValue />
                </SelectTrigger>

                <SelectContent>

                    <SelectItem value="ALL">
                        All Authentication
                    </SelectItem>

                    <SelectItem value="NONE">
                        No Authentication
                    </SelectItem>

                    <SelectItem value="URI_EMBEDDED">
                        Embedded URI
                    </SelectItem>

                    <SelectItem value="USERNAME_PASSWORD">
                        Username & Password
                    </SelectItem>

                    <SelectItem value="X509">
                        X.509
                    </SelectItem>

                    <SelectItem value="AWS_IAM">
                        AWS IAM
                    </SelectItem>

                    <SelectItem value="OIDC">
                        OIDC
                    </SelectItem>

                </SelectContent>

            </Select>

            {/* CONNECTION STATUS */}

            <Select
                value={status}
                onValueChange={value =>
                    onStatusChange(
                        value as AtlasConnectionStatusFilter,
                    )
                }
            >

                <SelectTrigger
                    className="w-44"
                    aria-label="Connection test status"
                >
                    <SelectValue />
                </SelectTrigger>

                <SelectContent>

                    <SelectItem value="ALL">
                        All Statuses
                    </SelectItem>

                    <SelectItem value="CONNECTED">
                        Last Test Passed
                    </SelectItem>

                    <SelectItem value="NOT_TESTED">
                        Not Tested
                    </SelectItem>

                    <SelectItem value="TESTING">
                        Testing
                    </SelectItem>

                    <SelectItem value="AUTHENTICATION_FAILED">
                        Authentication Failed
                    </SelectItem>

                    <SelectItem value="CONNECTION_TIMEOUT">
                        Connection Timeout
                    </SelectItem>

                    <SelectItem value="NETWORK_ERROR">
                        Network Error
                    </SelectItem>

                    <SelectItem value="FAILED">
                        Failed
                    </SelectItem>

                </SelectContent>

            </Select>

            {/* DEFAULT CONNECTION */}

            <Select
                value={defaultFilter}
                onValueChange={value =>
                    onDefaultFilterChange(
                        value as AtlasConnectionDefaultFilter,
                    )
                }
            >

                <SelectTrigger
                    className="w-36"
                    aria-label="Default connection filter"
                >
                    <SelectValue />
                </SelectTrigger>

                <SelectContent>

                    <SelectItem value="ALL">
                        All Connections
                    </SelectItem>

                    <SelectItem value="DEFAULT">
                        Default Only
                    </SelectItem>

                    <SelectItem value="NON_DEFAULT">
                        Non-default
                    </SelectItem>

                </SelectContent>

            </Select>

            <Button
                variant="outline"
                onClick={onReset}
            >

                <RotateCcw className="mr-2 size-4" />

                Reset

            </Button>

        </div>
    );
}
