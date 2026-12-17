import {
    Database,
    Star,
    ShieldCheck,
    ShieldAlert,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
} from "lucide-react";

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

import AtlasBadge from "../../common/components/AtlasBadge";
import AtlasAuthTypeBadge from "../../common/components/AtlasAuthTypeBadge";
import AtlasConnectionStatusBadge from "../../common/components/AtlasConnectionStatusBadge";
import AtlasEmptyState from "../../common/components/AtlasEmptyState";

import AtlasConnectionTypeBadge from "./AtlasConnectionTypeBadge";
import AtlasConnectionActions from "./AtlasConnectionActions";

import {
    formatAtlasDateTime,
} from "../../common/utils/atlasFormat.utils";

import type {
    AtlasConnectionResponse,
} from "../types/atlasConnection.types";

interface AtlasConnectionsTableProps {
    connections: AtlasConnectionResponse[];
    page: number;
    pageSize: number;
    totalElements: number;
    totalPages: number;
    isLoading?: boolean;
    isFetching?: boolean;
    hasFilters?: boolean;
    actionsDisabled?: boolean;
    testingConnectionId?: string | null;
    deletingConnectionId?: string | null;
    settingDefaultConnectionId?: string | null;
    onPageChange: (page: number) => void;
    onPageSizeChange: (pageSize: number) => void;
    onResetFilters: () => void;
    onAdd?: () => void;
    onEdit?: (connection: AtlasConnectionResponse) => void;
    onDelete?: (connection: AtlasConnectionResponse) => void;
    onTest?: (connection: AtlasConnectionResponse) => void;
    onSetDefault?: (
        connection: AtlasConnectionResponse
    ) => void;
}

function CredentialConfiguration({
    connection,
}: {
    connection: AtlasConnectionResponse;
}) {

    return (
        <div className="space-y-1 text-xs">

            {connection.authType === "USERNAME_PASSWORD" && (

                <>

                    <p className="text-muted-foreground">

                        Username: {connection.username
                            ? "Configured"
                            : "Not configured"}

                    </p>

                    <p className="text-muted-foreground">

                        Password: {connection.passwordConfigured
                            ? "Configured"
                            : "Not configured"}

                    </p>

                </>

            )}

            {connection.authType === "URI_EMBEDDED" && (

                <p className="text-muted-foreground">

                    URI: {connection.connectionStringConfigured
                        ? "Configured"
                        : "Not configured"}

                </p>

            )}

            {connection.authType === "NONE" && (

                <p className="text-muted-foreground">
                    No database credentials
                </p>

            )}

        </div>
    );
}

function ConnectionDestination({
    connection,
}: {
    connection: AtlasConnectionResponse;
}) {

    if (connection.connectionType === "HOST_PORT") {

        return (
            <div className="space-y-1">

                <p className="max-w-56 break-all font-mono text-xs">

                    {connection.host || "—"}

                    {connection.port
                        ? `:${connection.port}`
                        : ""}

                </p>

                <p className="text-xs text-muted-foreground">

                    Database: {connection.databaseName || "—"}

                </p>

            </div>
        );
    }

    return (
        <div className="space-y-1">

            <p className="text-xs">

                {connection.connectionStringConfigured
                    ? "Saved URI configured"
                    : connection.connectionType === "ATLAS_SRV"
                        ? "Atlas SRV destination"
                        : "URI not configured"}

            </p>

            <p className="text-xs text-muted-foreground">

                Database: {connection.databaseName || "—"}

            </p>

        </div>
    );
}

export default function AtlasConnectionsTable({
    connections,
    page,
    pageSize,
    totalElements,
    totalPages,
    isLoading = false,
    isFetching = false,
    hasFilters = false,
    actionsDisabled = false,
    testingConnectionId = null,
    deletingConnectionId = null,
    settingDefaultConnectionId = null,
    onPageChange,
    onPageSizeChange,
    onResetFilters,
    onAdd,
    onEdit,
    onDelete,
    onTest,
    onSetDefault,
}: AtlasConnectionsTableProps) {

    const firstItem =
        totalElements === 0
            ? 0
            : page * pageSize + 1;

    const lastItem = Math.min(
        (page + 1) * pageSize,
        totalElements,
    );

    return (
        <div className="space-y-4">

            <div className="overflow-x-auto rounded-md border">

                <Table>

                    <TableHeader>

                        <TableRow>

                            <TableHead>Connection Name</TableHead>

                            <TableHead>Type</TableHead>

                            <TableHead>Authentication</TableHead>

                            <TableHead>Destination</TableHead>

                            <TableHead>TLS</TableHead>

                            <TableHead>Last Test Status</TableHead>

                            <TableHead>Last Tested</TableHead>

                            <TableHead className="w-16 text-right">
                                Actions
                            </TableHead>

                        </TableRow>

                    </TableHeader>

                    <TableBody>

                        {isLoading && (

                            Array.from({ length: 5 }).map(
                                (_, rowIndex) => (

                                    <TableRow key={rowIndex}>

                                        {Array.from({
                                            length: 8,
                                        }).map((_, columnIndex) => (

                                            <TableCell
                                                key={columnIndex}
                                            >

                                                <Skeleton className="h-5 w-full min-w-16" />

                                            </TableCell>

                                        ))}

                                    </TableRow>

                                ),
                            )

                        )}

                        {!isLoading && connections.length === 0 && (

                            <TableRow>

                                <TableCell colSpan={8}>

                                    <AtlasEmptyState
                                        icon={Database}
                                        title={
                                            hasFilters
                                                ? "No matching connections"
                                                : "No saved connections"
                                        }
                                        description={
                                            hasFilters
                                                ? "Try changing the search or filters."
                                                : "Save a database connection profile for this cluster."
                                        }
                                        action={
                                            hasFilters ? (

                                                <Button
                                                    variant="outline"
                                                    onClick={onResetFilters}
                                                >
                                                    Reset Filters
                                                </Button>

                                            ) : onAdd ? (

                                                <Button onClick={onAdd}>
                                                    Add Connection
                                                </Button>

                                            ) : undefined
                                        }
                                    />

                                </TableCell>

                            </TableRow>

                        )}

                        {!isLoading && connections.map(connection => (

                            <TableRow key={connection.id}>

                                {/* NAME */}

                                <TableCell>

                                    <div className="min-w-44 space-y-1">

                                        <div className="flex items-center gap-2">

                                            <span className="break-words font-medium">

                                                {connection.connectionName}

                                            </span>

                                            {connection.defaultConnection && (

                                                <Star
                                                    className="size-4 shrink-0 fill-amber-400 text-amber-500"
                                                    aria-label="Default connection"
                                                />

                                            )}

                                        </div>

                                        {connection.defaultConnection && (

                                            <AtlasBadge tone="warning">
                                                Default
                                            </AtlasBadge>

                                        )}

                                        {connection.description && (

                                            <p className="max-w-56 truncate text-xs text-muted-foreground">

                                                {connection.description}

                                            </p>

                                        )}

                                    </div>

                                </TableCell>

                                {/* TYPE */}

                                <TableCell>

                                    <AtlasConnectionTypeBadge
                                        connectionType={
                                            connection.connectionType
                                        }
                                    />

                                </TableCell>

                                {/* AUTHENTICATION */}

                                <TableCell>

                                    <div className="space-y-2">

                                        <AtlasAuthTypeBadge
                                            authType={connection.authType}
                                        />

                                        <CredentialConfiguration
                                            connection={connection}
                                        />

                                    </div>

                                </TableCell>

                                {/* DESTINATION */}

                                <TableCell>

                                    <ConnectionDestination
                                        connection={connection}
                                    />

                                </TableCell>

                                {/* TLS */}

                                <TableCell>

                                    {connection.tlsEnabled === true ? (

                                        <AtlasBadge
                                            tone="success"
                                            icon={
                                                <ShieldCheck className="size-3" />
                                            }
                                        >
                                            Enabled
                                        </AtlasBadge>

                                    ) : connection.tlsEnabled === false ? (

                                        <AtlasBadge
                                            tone="danger"
                                            icon={
                                                <ShieldAlert className="size-3" />
                                            }
                                        >
                                            Disabled
                                        </AtlasBadge>

                                    ) : (

                                        <AtlasBadge tone="neutral">
                                            Unknown
                                        </AtlasBadge>

                                    )}

                                </TableCell>

                                {/* CONNECTION STATUS */}

                                <TableCell>

                                    <AtlasConnectionStatusBadge
                                        status={
                                            testingConnectionId === connection.id
                                                ? "TESTING"
                                                : connection.connectionStatus
                                        }
                                    />

                                </TableCell>

                                {/* LAST TESTED */}

                                <TableCell className="whitespace-nowrap text-xs">

                                    {formatAtlasDateTime(
                                        connection.lastTestedAt,
                                    )}

                                </TableCell>

                                {/* ACTIONS */}

                                <TableCell className="text-right">

                                    <AtlasConnectionActions
                                        connection={connection}
                                        disabled={actionsDisabled}
                                        isTesting={
                                            testingConnectionId === connection.id
                                        }
                                        isDeleting={
                                            deletingConnectionId === connection.id
                                        }
                                        isSettingDefault={
                                            settingDefaultConnectionId === connection.id
                                        }
                                        {...(onEdit ? { onEdit } : {})}
                                        {...(onDelete ? { onDelete } : {})}
                                        {...(onTest ? { onTest } : {})}
                                        {...(onSetDefault
                                            ? { onSetDefault }
                                            : {})}
                                    />

                                </TableCell>

                            </TableRow>

                        ))}

                    </TableBody>

                </Table>

            </div>

            {/* PAGINATION */}

            <div className="flex flex-wrap items-center justify-between gap-4">

                <p className="text-sm text-muted-foreground">

                    Showing {firstItem}–{lastItem} of {totalElements}

                    {isFetching && " · Refreshing..."}

                </p>

                <div className="flex flex-wrap items-center gap-2">

                    <span className="text-sm text-muted-foreground">
                        Rows per page
                    </span>

                    <Select
                        value={String(pageSize)}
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

                            {[10, 20, 50, 100].map(size => (

                                <SelectItem
                                    key={size}
                                    value={String(size)}
                                >
                                    {size}
                                </SelectItem>

                            ))}

                        </SelectContent>

                    </Select>

                    <span className="px-2 text-sm">

                        Page {totalPages === 0 ? 0 : page + 1}
                        {" of "}
                        {totalPages}

                    </span>

                    <Button
                        variant="outline"
                        size="icon"
                        aria-label="First page"
                        disabled={page === 0}
                        onClick={() => onPageChange(0)}
                    >
                        <ChevronsLeft className="size-4" />
                    </Button>

                    <Button
                        variant="outline"
                        size="icon"
                        aria-label="Previous page"
                        disabled={page === 0}
                        onClick={() => onPageChange(page - 1)}
                    >
                        <ChevronLeft className="size-4" />
                    </Button>

                    <Button
                        variant="outline"
                        size="icon"
                        aria-label="Next page"
                        disabled={
                            totalPages === 0
                            || page >= totalPages - 1
                        }
                        onClick={() => onPageChange(page + 1)}
                    >
                        <ChevronRight className="size-4" />
                    </Button>

                    <Button
                        variant="outline"
                        size="icon"
                        aria-label="Last page"
                        disabled={
                            totalPages === 0
                            || page >= totalPages - 1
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
    );
}
