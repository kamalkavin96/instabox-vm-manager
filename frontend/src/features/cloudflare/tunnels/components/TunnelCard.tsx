import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    Network,
    MoreVertical,
    ArrowUpRight,
    Copy,
    Pencil,
    Trash2,
    RefreshCw,
    Clock,
    Server,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import {
    Card,
    CardContent,
    CardFooter,
} from "@/components/ui/card";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
    TunnelStatusBadge,
} from "./TunnelStatusBadge";

import {
    RenameTunnelModal,
} from "./RenameTunnelModal";

import {
    DeleteTunnelModal,
} from "./DeleteTunnelModal";

import {
    useSyncCloudflareTunnelMutation,
} from "../api/cloudflareTunnelApi";

import type {
    CloudflareTunnel,
} from "../types/tunnel.types";

import {
    copyToClipboard,
    formatDate,
    formatConfigSource,
    formatTunnelType,
    getErrorMessage,
} from "../utils/tunnel.utils";

interface TunnelCardProps {
    tunnel: CloudflareTunnel;
    accountName?: string;
}

export function TunnelCard({
    tunnel,
    accountName,
}: TunnelCardProps) {

    const navigate = useNavigate();

    const [renameOpen, setRenameOpen] =
        useState(false);

    const [deleteOpen, setDeleteOpen] =
        useState(false);

    const [
        syncTunnel,
        { isLoading: syncing },
    ] = useSyncCloudflareTunnelMutation();

    const openTunnel = () => {

        navigate(
            `/cloudflare/tunnels/`
            + `${encodeURIComponent(tunnel.accountId)}/`
            + encodeURIComponent(tunnel.tunnelId)
        );
    };

    const handleSync = async () => {

        try {

            await syncTunnel({

                accountId: tunnel.accountId,
                tunnelId: tunnel.tunnelId,

            }).unwrap();

            toast.success("Tunnel synchronized");

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to synchronize tunnel"
                )
            );
        }
    };

    return (
        <>

            <Card className="gap-0 overflow-hidden py-0 transition-all hover:border-primary/40 hover:shadow-sm">

                <CardContent className="space-y-4 p-4">

                    {/* HEADER */}

                    <div className="flex items-start gap-3">

                        <div className="rounded-xl bg-orange-500/10 p-3">

                            <Network className="size-6 text-orange-500" />

                        </div>

                        <div className="min-w-0 flex-1">

                            <button
                                className="max-w-full truncate text-left font-semibold hover:text-primary"
                                onClick={openTunnel}
                            >
                                {tunnel.name}
                            </button>

                            <p className="truncate text-xs text-muted-foreground">
                                {accountName ?? tunnel.accountId}
                            </p>

                            <div className="mt-2">

                                <TunnelStatusBadge
                                    status={tunnel.status}
                                />

                            </div>

                        </div>

                        <DropdownMenu>

                            <DropdownMenuTrigger asChild>

                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Tunnel actions"
                                >
                                    <MoreVertical className="size-4" />
                                </Button>

                            </DropdownMenuTrigger>

                            <DropdownMenuContent align="end">

                                <DropdownMenuItem onClick={openTunnel}>

                                    <ArrowUpRight className="size-4" />

                                    View Details

                                </DropdownMenuItem>

                                <DropdownMenuItem
                                    disabled={syncing}
                                    onClick={handleSync}
                                >

                                    <RefreshCw className="size-4" />

                                    Synchronize

                                </DropdownMenuItem>

                                <DropdownMenuItem
                                    onClick={() => setRenameOpen(true)}
                                >

                                    <Pencil className="size-4" />

                                    Rename

                                </DropdownMenuItem>

                                <DropdownMenuItem
                                    onClick={() =>
                                        copyToClipboard(
                                            tunnel.tunnelId,
                                            "Tunnel ID"
                                        )
                                    }
                                >

                                    <Copy className="size-4" />

                                    Copy Tunnel ID

                                </DropdownMenuItem>

                                <DropdownMenuSeparator />

                                <DropdownMenuItem
                                    className="text-destructive"
                                    onClick={() => setDeleteOpen(true)}
                                >

                                    <Trash2 className="size-4" />

                                    Delete

                                </DropdownMenuItem>

                            </DropdownMenuContent>

                        </DropdownMenu>

                    </div>

                    {/* TUNNEL ID */}

                    <div className="rounded-lg border bg-muted/30 p-3">

                        <p className="text-xs text-muted-foreground">
                            Tunnel ID
                        </p>

                        <div className="mt-1 flex items-center gap-2">

                            <code className="min-w-0 flex-1 truncate text-xs">
                                {tunnel.tunnelId}
                            </code>

                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-6"
                                aria-label="Copy tunnel ID"
                                onClick={() =>
                                    copyToClipboard(
                                        tunnel.tunnelId,
                                        "Tunnel ID"
                                    )
                                }
                            >
                                <Copy className="size-3" />
                            </Button>

                        </div>

                    </div>

                    {/* METADATA */}

                    <div className="flex flex-wrap gap-2">

                        <Badge variant="secondary">

                            <Server className="mr-1 size-3" />

                            {formatTunnelType(tunnel.tunnelType)}

                        </Badge>

                        <Badge variant="outline">
                            {formatConfigSource(tunnel.configSource)}
                        </Badge>

                    </div>

                    <div className="flex items-center gap-2 text-xs text-muted-foreground">

                        <Clock className="size-3.5" />

                        Synced: {formatDate(tunnel.syncedAt)}

                    </div>

                </CardContent>

                <CardFooter className="border-t bg-muted/20 p-3">

                    <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={openTunnel}
                    >

                        Manage Tunnel

                        <ArrowUpRight className="size-4" />

                    </Button>

                </CardFooter>

            </Card>

            <RenameTunnelModal
                tunnel={tunnel}
                open={renameOpen}
                onOpenChange={setRenameOpen}
            />

            <DeleteTunnelModal
                tunnel={tunnel}
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
            />

        </>
    );
}