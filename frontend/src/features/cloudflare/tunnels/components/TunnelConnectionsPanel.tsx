import { useState } from "react";

import {
    RefreshCw,
    Activity,
    Trash2,
    Eye,
    Loader2,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import {
    useGetCloudflareTunnelConnectionsQuery,
    useCleanupCloudflareTunnelConnectionsMutation,
    useLazyGetCloudflareTunnelConnectorQuery,
} from "../api/cloudflareTunnelApi";

import type {
    TunnelIdentifier,
    TunnelConnector,
} from "../types/tunnel.types";

import {
    formatDate,
    getErrorMessage,
} from "../utils/tunnel.utils";

export function TunnelConnectionsPanel({
    accountId,
    tunnelId,
}: TunnelIdentifier) {

    const params = { accountId, tunnelId };

    const connections =
        useGetCloudflareTunnelConnectionsQuery(params);

    const [
        cleanupConnections,
        { isLoading: cleaning },
    ] = useCleanupCloudflareTunnelConnectionsMutation();

    const [
        getConnector,
        { isFetching: loadingConnector },
    ] = useLazyGetCloudflareTunnelConnectorQuery();

    const [connector, setConnector] =
        useState<TunnelConnector | null>(null);

    const [connectorOpen, setConnectorOpen] =
        useState(false);

    const [connectorError, setConnectorError] =
        useState<string | null>(null);

    const records = connections.data ?? [];

    const handleConnector = async (
        connectorId: string
    ) => {

        setConnector(null);
        setConnectorError(null);
        setConnectorOpen(true);

        try {

            const result = await getConnector({

                ...params,
                connectorId,

            }).unwrap();

            setConnector(result);

        } catch (error) {

            setConnectorError(
                getErrorMessage(
                    error,
                    "Unable to load connector"
                )
            );
        }
    };

    const handleCleanup = async (
        clientId?: string
    ) => {

        const confirmed = window.confirm(
            clientId
                ? `Clean up connections for ${clientId}?`
                : "Clean up all connections for this tunnel? "
                    + "Traffic may be temporarily affected."
        );

        if (!confirmed) {
            return;
        }

        try {

            await cleanupConnections({

                ...params,
                clientId,
                all: !clientId,

            }).unwrap();

            toast.success("Connection cleanup completed");

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to clean up connections"
                )
            );
        }
    };

    return (
        <>

            <Card>

                <CardHeader>

                    <div className="flex flex-wrap items-center justify-between gap-3">

                        <CardTitle className="flex items-center gap-2">

                            <Activity className="size-5" />

                            Tunnel Connections

                            <Badge variant="secondary">
                                {records.length}
                            </Badge>

                        </CardTitle>

                        <div className="flex gap-2">

                            <Button
                                variant="outline"
                                size="sm"
                                disabled={connections.isFetching}
                                onClick={() => connections.refetch()}
                            >

                                <RefreshCw
                                    className={
                                        connections.isFetching
                                            ? "size-4 animate-spin"
                                            : "size-4"
                                    }
                                />

                                Refresh

                            </Button>

                            <Button
                                variant="destructive"
                                size="sm"
                                disabled={
                                    cleaning ||
                                    connections.isError ||
                                    records.length === 0
                                }
                                onClick={() => handleCleanup()}
                            >

                                <Trash2 className="size-4" />

                                Cleanup All

                            </Button>

                        </div>

                    </div>

                </CardHeader>

                <CardContent>

                    {connections.isLoading ? (

                        <Skeleton className="h-40 w-full" />

                    ) : connections.isError ? (

                        <div className="space-y-3 py-8 text-center">

                            <p className="text-sm text-destructive">
                                Unable to load tunnel connections.
                            </p>

                            <Button
                                variant="outline"
                                onClick={() => connections.refetch()}
                            >
                                Retry
                            </Button>

                        </div>

                    ) : records.length === 0 ? (

                        <div className="py-12 text-center">

                            <Activity className="mx-auto size-10 text-muted-foreground" />

                            <p className="mt-3 font-medium">
                                No connections found
                            </p>

                            <p className="mt-1 text-sm text-muted-foreground">
                                Install and start cloudflared on your server.
                            </p>

                        </div>

                    ) : (

                        <div className="overflow-x-auto">

                            <Table>

                                <TableHeader>

                                    <TableRow>

                                        <TableHead>Connector ID</TableHead>

                                        <TableHead>Location</TableHead>

                                        <TableHead>Origin IP</TableHead>

                                        <TableHead>Version</TableHead>

                                        <TableHead>Status</TableHead>

                                        <TableHead>Connected At</TableHead>

                                        <TableHead>Actions</TableHead>

                                    </TableRow>

                                </TableHeader>

                                <TableBody>

                                    {records.map((connection, index) => (

                                        <TableRow
                                            key={
                                                connection.uuid
                                                ?? connection.id
                                                ?? index
                                            }
                                        >

                                            <TableCell className="max-w-40 truncate font-mono text-xs">

                                                {connection.client_id ?? "—"}

                                            </TableCell>

                                            <TableCell>

                                                {connection.colo_name ?? "—"}

                                            </TableCell>

                                            <TableCell>

                                                {connection.origin_ip ?? "—"}

                                            </TableCell>

                                            <TableCell>

                                                {connection.client_version ?? "—"}

                                            </TableCell>

                                            <TableCell>

                                                <Badge variant="outline">

                                                    {connection.is_pending_reconnect
                                                        ? "Reconnecting"
                                                        : "Reported connection"
                                                    }

                                                </Badge>

                                            </TableCell>

                                            <TableCell>

                                                {formatDate(connection.opened_at ?? null)}

                                            </TableCell>

                                            <TableCell>

                                                <div className="flex gap-1">

                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        aria-label="View connector"
                                                        disabled={
                                                            !connection.client_id ||
                                                            loadingConnector
                                                        }
                                                        onClick={() =>
                                                            handleConnector(
                                                                connection.client_id!
                                                            )
                                                        }
                                                    >

                                                        <Eye className="size-4" />

                                                    </Button>

                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        aria-label="Cleanup connector connections"
                                                        disabled={
                                                            cleaning ||
                                                            !connection.client_id
                                                        }
                                                        onClick={() =>
                                                            handleCleanup(
                                                                connection.client_id
                                                            )
                                                        }
                                                    >

                                                        <Trash2 className="size-4 text-destructive" />

                                                    </Button>

                                                </div>

                                            </TableCell>

                                        </TableRow>

                                    ))}

                                </TableBody>

                            </Table>

                        </div>

                    )}

                </CardContent>

            </Card>

            <Dialog
                open={connectorOpen}
                onOpenChange={setConnectorOpen}
            >

                <DialogContent className="sm:max-w-[750px]">

                    <DialogHeader>

                        <DialogTitle>
                            Connector Details
                        </DialogTitle>

                    </DialogHeader>

                    {loadingConnector ? (

                        <div className="flex justify-center py-10">

                            <Loader2 className="size-6 animate-spin" />

                        </div>

                    ) : connectorError ? (

                        <p className="text-sm text-destructive">
                            {connectorError}
                        </p>

                    ) : (

                        <pre className="max-h-[500px] overflow-auto rounded-lg border bg-muted/40 p-4 text-xs">

                            {JSON.stringify(connector, null, 2)}

                        </pre>

                    )}

                </DialogContent>

            </Dialog>

        </>
    );
}