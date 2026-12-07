import { useState } from "react";

import { useNavigate } from "react-router-dom";

import {

    Network,

    Copy,

    MoreHorizontal,

    Pencil,

    Trash2,

    Terminal,

    ArrowUpRight,

    RefreshCw,

} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {

    Card,

    CardHeader,

    CardContent,

    CardFooter,

} from "@/components/ui/card";

import {

    DropdownMenu,

    DropdownMenuTrigger,

    DropdownMenuContent,

    DropdownMenuItem,

    DropdownMenuSeparator,

} from "@/components/ui/dropdown-menu";

import {
    useSyncCloudflareMeshNodeMutation,
} from "../api/cloudflareMeshApi";

import type {
    CloudflareMeshNode,
} from "../types/mesh.types";

import {

    copyToClipboard,

    formatDate,

    getErrorMessage,

} from "../../accounts/utils/account.utils";

import { MeshStatusBadge } from "./MeshStatusBadge";
import { MeshNodeFormModal } from "./MeshNodeFormModal";
import { DeleteMeshNodeModal } from "./DeleteMeshNodeModal";
import { MeshInstallationModal } from "./MeshInstallationModal";

interface Props {

    node: CloudflareMeshNode;

    accountName?: string;
}

export function MeshNodeCard({

    node,

    accountName,

}: Props) {

    const navigate = useNavigate();

    const [action, setAction] = useState<
        "edit" | "delete" | "install" | null
    >(null);

    const [syncNode, { isLoading }] =
        useSyncCloudflareMeshNodeMutation();

    const openDetails = () => navigate(

        `/cloudflare/mesh/${node.accountId}/${node.nodeId}`

    );

    const handleSync = async () => {

        try {

            await syncNode({

                accountId: node.accountId,

                nodeId: node.nodeId,

            }).unwrap();

            toast.success("Mesh node synchronized");

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Synchronization failed")
            );
        }
    };

    return (

        <>

            <Card className="gap-4 transition-shadow hover:shadow-md">

                <CardHeader>

                    <div className="flex items-start justify-between gap-3">

                        <div className="flex min-w-0 items-center gap-3">

                            <div className="rounded-lg bg-orange-500/10 p-3">

                                <Network className="size-6 text-orange-500" />

                            </div>

                            <div className="min-w-0">

                                <h3 className="truncate font-semibold">

                                    {node.name}

                                </h3>

                                <p className="truncate text-xs text-muted-foreground">

                                    {accountName ?? node.accountId}

                                </p>

                            </div>

                        </div>

                        <DropdownMenu>

                            <DropdownMenuTrigger asChild>

                                <Button
                                    variant="ghost"
                                    size="icon"
                                >

                                    <MoreHorizontal className="size-4" />

                                </Button>

                            </DropdownMenuTrigger>

                            <DropdownMenuContent align="end">

                                <DropdownMenuItem
                                    onClick={() => setAction("edit")}
                                >

                                    <Pencil className="size-4" />

                                    Rename

                                </DropdownMenuItem>

                                <DropdownMenuItem
                                    onClick={() => setAction("install")}
                                >

                                    <Terminal className="size-4" />

                                    Installation

                                </DropdownMenuItem>

                                <DropdownMenuItem
                                    disabled={isLoading}
                                    onClick={handleSync}
                                >

                                    <RefreshCw className="size-4" />

                                    Synchronize

                                </DropdownMenuItem>

                                <DropdownMenuSeparator />

                                <DropdownMenuItem
                                    className="text-destructive"
                                    onClick={() => setAction("delete")}
                                >

                                    <Trash2 className="size-4" />

                                    Delete

                                </DropdownMenuItem>

                            </DropdownMenuContent>

                        </DropdownMenu>

                    </div>

                </CardHeader>

                <CardContent className="space-y-4">

                    <MeshStatusBadge status={node.status} />

                    <div className="space-y-1">

                        <p className="text-xs text-muted-foreground">

                            Node ID

                        </p>

                        <div className="flex items-center gap-2">

                            <code className="min-w-0 flex-1 truncate text-xs">

                                {node.nodeId}

                            </code>

                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-7"
                                onClick={() =>
                                    copyToClipboard(
                                        node.nodeId,
                                        "Node ID"
                                    )
                                }
                            >

                                <Copy className="size-3.5" />

                            </Button>

                        </div>

                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">

                        <div>

                            <p className="text-muted-foreground">

                                Created

                            </p>

                            <p>{formatDate(node.nodeCreatedAt)}</p>

                        </div>

                        <div>

                            <p className="text-muted-foreground">

                                Last Synced

                            </p>

                            <p>{formatDate(node.syncedAt)}</p>

                        </div>

                    </div>

                </CardContent>

                <CardFooter className="flex justify-between gap-2 border-t pt-4">

                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setAction("install")}
                    >

                        <Terminal className="size-4" />

                        Install

                    </Button>

                    <Button
                        size="sm"
                        onClick={openDetails}
                    >

                        Manage

                        <ArrowUpRight className="size-4" />

                    </Button>

                </CardFooter>

            </Card>

            {action === "edit" && (

                <MeshNodeFormModal
                    accountId={node.accountId}
                    node={node}
                    open
                    onOpenChange={open => {

                        if (!open) setAction(null);

                    }}
                />

            )}

            {action === "delete" && (

                <DeleteMeshNodeModal
                    node={node}
                    open
                    onOpenChange={open => {

                        if (!open) setAction(null);

                    }}
                />

            )}

            {action === "install" && (

                <MeshInstallationModal
                    node={node}
                    open
                    onOpenChange={open => {

                        if (!open) setAction(null);

                    }}
                />

            )}

        </>

    );
}