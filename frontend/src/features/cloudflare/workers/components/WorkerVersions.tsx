import { useState } from "react";

import {
    ChevronLeft,
    ChevronRight,
    History,
} from "lucide-react";

import { Button } from "@/components/ui/button";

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
    useGetCloudflareWorkerVersionsQuery,
    useGetCloudflareWorkerVersionQuery,
} from "../api/cloudflareWorkerApi";

import type {
    WorkerIdentifier,
    WorkerVersion,
} from "../types/worker.types";

import {
    extractArray,
    formatDate,
} from "../utils/worker.utils";

import { WorkerJsonPanel } from "./WorkerJsonPanel";

const PAGE_SIZE = 20;

export function WorkerVersions(args: WorkerIdentifier) {

    const [page, setPage] = useState(1);

    const [versionId, setVersionId] =
        useState<string | null>(null);

    const versions = useGetCloudflareWorkerVersionsQuery({
        ...args,
        page,
        perPage: PAGE_SIZE,
    });

    const version = useGetCloudflareWorkerVersionQuery({
        ...args,
        versionId: versionId ?? "",
    }, {
        skip: !versionId,
    });

    const items = extractArray<WorkerVersion>(
        versions.currentData,
        "items",
        "versions",
        "result"
    );

    return (
        <>
            <Card>

                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <History className="size-5" />
                        Version History
                    </CardTitle>
                </CardHeader>

                <CardContent className="space-y-4">

                    {versions.isFetching ? (

                        <p className="py-8 text-center">
                            Loading versions...
                        </p>

                    ) : versions.isError ? (

                        <div className="space-y-3 text-center">
                            <p className="text-destructive">
                                Unable to load versions.
                            </p>

                            <Button
                                variant="outline"
                                onClick={() => versions.refetch()}
                            >
                                Retry
                            </Button>
                        </div>

                    ) : items.length === 0 ? (

                        <p className="py-8 text-center text-muted-foreground">
                            No versions on this page.
                        </p>

                    ) : (

                        <Table>

                            <TableHeader>
                                <TableRow>
                                    <TableHead>Version</TableHead>
                                    <TableHead>Version ID</TableHead>
                                    <TableHead>Created</TableHead>
                                    <TableHead>Details</TableHead>
                                </TableRow>
                            </TableHeader>

                            <TableBody>

                                {items.map((item) => (

                                    <TableRow key={item.id}>

                                        <TableCell>
                                            {item.number ?? "—"}
                                        </TableCell>

                                        <TableCell className="font-mono text-xs">
                                            {item.id}
                                        </TableCell>

                                        <TableCell>
                                            {formatDate(
                                                typeof item.metadata?.created_on === "string"
                                                    ? item.metadata.created_on
                                                    : null
                                            )}
                                        </TableCell>

                                        <TableCell>

                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    setVersionId(item.id)
                                                }
                                            >
                                                View
                                            </Button>

                                        </TableCell>

                                    </TableRow>

                                ))}

                            </TableBody>

                        </Table>

                    )}

                    <div className="flex items-center justify-between">

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={page === 1 || versions.isFetching}
                            onClick={() => setPage((value) => value - 1)}
                        >
                            <ChevronLeft className="size-4" />
                            Previous
                        </Button>

                        <span className="text-sm text-muted-foreground">
                            Page {page}
                        </span>

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={
                                items.length < PAGE_SIZE ||
                                versions.isFetching
                            }
                            onClick={() => setPage((value) => value + 1)}
                        >
                            Next
                            <ChevronRight className="size-4" />
                        </Button>

                    </div>

                </CardContent>

            </Card>

            <Dialog
                open={versionId !== null}
                onOpenChange={(open) => {
                    if (!open) setVersionId(null);
                }}
            >
                <DialogContent className="sm:max-w-4xl">

                    <DialogHeader>
                        <DialogTitle>Version Details</DialogTitle>
                    </DialogHeader>

                    <WorkerJsonPanel
                        title={versionId ?? ""}
                        data={version.currentData}
                        loading={version.isFetching}
                        error={version.isError}
                    />

                </DialogContent>
            </Dialog>

        </>
    );
}