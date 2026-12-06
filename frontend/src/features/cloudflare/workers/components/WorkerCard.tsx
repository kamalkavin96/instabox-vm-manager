import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    Code2,
    Copy,
    MoreHorizontal,
    Pencil,
    Trash2,
    ArrowUpRight,
    Clock,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import {
    Card,
    CardContent,
    CardHeader,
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
    AccountStatusBadge,
} from "../../accounts/components/AccountStatusBadge";

import { EditWorkerModal } from "./EditWorkerModal";
import { DeleteWorkerModal } from "./DeleteWorkerModal";
import { SyncWorkerButton } from "./SyncWorkersButton";

import type {
    CloudflareWorker,
} from "../types/worker.types";

import {
    getWorkerRoute,
    copyToClipboard,
    formatRelativeTime,
} from "../utils/worker.utils";

interface WorkerCardProps {
    worker: CloudflareWorker;
    accountName?: string;
}

export function WorkerCard({
    worker,
    accountName,
}: WorkerCardProps) {

    const navigate = useNavigate();

    const [editOpen, setEditOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);

    const openDetails = () =>
        navigate(getWorkerRoute(worker));

    return (
        <>
            <Card className="gap-0 overflow-hidden py-0
                             transition-all hover:border-orange-500/40
                             hover:shadow-md">

                <CardHeader className="p-4">

                    <div className="flex items-start gap-3">

                        <div className="rounded-xl bg-orange-500/10 p-3">
                            <Code2 className="size-6 text-orange-500" />
                        </div>

                        <div className="min-w-0 flex-1">

                            <button
                                className="block max-w-full truncate
                                           text-left font-semibold
                                           hover:text-orange-500"
                                onClick={openDetails}
                            >
                                {worker.name}
                            </button>

                            <p className="mt-1 truncate text-xs text-muted-foreground">
                                {accountName ?? worker.accountId}
                            </p>

                            <Badge
                                variant="outline"
                                className="mt-2"
                            >
                                {worker.workerDeployedAt
                                    ? "Deployment recorded"
                                    : "No deployment recorded"
                                }
                            </Badge>

                        </div>

                        <DropdownMenu>

                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Worker actions"
                                >
                                    <MoreHorizontal className="size-4" />
                                </Button>
                            </DropdownMenuTrigger>

                            <DropdownMenuContent align="end">

                                <DropdownMenuItem onClick={openDetails}>
                                    <ArrowUpRight className="size-4" />
                                    Manage
                                </DropdownMenuItem>

                                <DropdownMenuItem
                                    onClick={() => setEditOpen(true)}
                                >
                                    <Pencil className="size-4" />
                                    Edit Worker
                                </DropdownMenuItem>

                                <DropdownMenuItem
                                    onClick={() =>
                                        copyToClipboard(
                                            worker.workerId,
                                            "Worker ID"
                                        )
                                    }
                                >
                                    <Copy className="size-4" />
                                    Copy Worker ID
                                </DropdownMenuItem>

                                <DropdownMenuSeparator />

                                <DropdownMenuItem
                                    className="text-destructive"
                                    onClick={() => setDeleteOpen(true)}
                                >
                                    <Trash2 className="size-4" />
                                    Delete Worker
                                </DropdownMenuItem>

                            </DropdownMenuContent>

                        </DropdownMenu>

                    </div>

                </CardHeader>

                <CardContent className="space-y-3 px-4 pb-4">

                    <div className="rounded-lg border bg-muted/30 p-2.5">

                        <p className="text-xs text-muted-foreground">
                            Worker ID
                        </p>

                        <div className="mt-1 flex items-center gap-2">

                            <code className="min-w-0 flex-1 truncate text-xs">
                                {worker.workerId}
                            </code>

                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-7"
                                aria-label="Copy Worker ID"
                                onClick={() =>
                                    copyToClipboard(
                                        worker.workerId,
                                        "Worker ID"
                                    )
                                }
                            >
                                <Copy className="size-3.5" />
                            </Button>

                        </div>

                    </div>

                    <div className="flex items-center justify-between text-sm">

                        <span className="text-muted-foreground">
                            Observability
                        </span>

                        <AccountStatusBadge
                            enabled={worker.observabilityEnabled}
                        />

                    </div>

                    <div className="flex items-center justify-between text-sm">

                        <span className="text-muted-foreground">
                            Workers.dev
                        </span>

                        <AccountStatusBadge
                            enabled={worker.subdomainEnabled}
                        />

                    </div>

                    <div className="flex items-center justify-between text-sm">

                        <span className="text-muted-foreground">
                            Logpush
                        </span>

                        <AccountStatusBadge enabled={worker.logpush} />

                    </div>

                    <div className="flex flex-wrap gap-1">

                        {worker.tags?.slice(0, 5).map((tag) => (
                            <Badge key={tag} variant="secondary">
                                {tag}
                            </Badge>
                        ))}

                    </div>

                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="size-3.5" />
                        {formatRelativeTime(worker.syncedAt)}
                    </div>

                </CardContent>

                <CardFooter className="flex justify-between border-t bg-muted/20 p-3">

                    <SyncWorkerButton
                        accountId={worker.accountId}
                        workerId={worker.workerId}
                    />

                    <Button size="sm" onClick={openDetails}>
                        Manage
                        <ArrowUpRight className="size-4" />
                    </Button>

                </CardFooter>

            </Card>

            <EditWorkerModal
                worker={worker}
                open={editOpen}
                onOpenChange={setEditOpen}
            />

            <DeleteWorkerModal
                worker={worker}
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
            />

        </>
    );
}