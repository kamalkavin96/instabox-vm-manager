import { Rocket, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import {
    useGetCloudflareWorkerDeploymentsQuery,
} from "../api/cloudflareWorkerApi";

import type {
    WorkerIdentifier,
    WorkerDeployment,
} from "../types/worker.types";

import {
    extractArray,
    formatDate,
} from "../utils/worker.utils";

export function WorkerDeployments(args: WorkerIdentifier) {

    const query =
        useGetCloudflareWorkerDeploymentsQuery(args);

    const deployments = extractArray<WorkerDeployment>(
        query.data,
        "deployments",
        "items",
        "result"
    );

    return (
        <Card>

            <CardHeader>

                <div className="flex items-center justify-between">

                    <CardTitle className="flex items-center gap-2">
                        <Rocket className="size-5" />
                        Deployments
                    </CardTitle>

                    <Button
                        variant="outline"
                        size="icon"
                        disabled={query.isFetching}
                        onClick={() => query.refetch()}
                        aria-label="Refresh deployments"
                    >
                        <RefreshCw className="size-4" />
                    </Button>

                </div>

            </CardHeader>

            <CardContent className="space-y-4">

                {query.isLoading ? (

                    <p className="py-8 text-center">
                        Loading deployments...
                    </p>

                ) : query.isError ? (

                    <p className="py-8 text-center text-destructive">
                        Unable to load deployments.
                    </p>

                ) : deployments.length === 0 ? (

                    <p className="py-8 text-center text-muted-foreground">
                        No deployments available.
                    </p>

                ) : (

                    deployments.map((deployment) => (

                        <div
                            key={deployment.id}
                            className="space-y-3 rounded-lg border p-4"
                        >

                            <div className="flex flex-wrap items-center justify-between gap-2">

                                <code className="break-all text-xs">
                                    {deployment.id}
                                </code>

                                <Badge variant="outline">
                                    {deployment.strategy ?? "Deployment"}
                                </Badge>

                            </div>

                            <div className="grid gap-2 text-sm sm:grid-cols-2">

                                <p>
                                    <span className="text-muted-foreground">
                                        Created:{" "}
                                    </span>

                                    {formatDate(deployment.created_on)}
                                </p>

                                <p>
                                    <span className="text-muted-foreground">
                                        Source:{" "}
                                    </span>

                                    {deployment.source ?? "—"}
                                </p>

                                <p>
                                    <span className="text-muted-foreground">
                                        Author:{" "}
                                    </span>

                                    {deployment.author_email ?? "—"}
                                </p>

                            </div>

                            {deployment.versions?.map((version) => (

                                <div
                                    key={version.version_id}
                                    className="rounded-md bg-muted/40 p-3"
                                >

                                    <div className="flex justify-between gap-2 text-xs">

                                        <code className="break-all">
                                            {version.version_id}
                                        </code>

                                        <span>
                                            {version.percentage}%
                                        </span>

                                    </div>

                                    <progress
                                        className="mt-2 h-2 w-full"
                                        max={100}
                                        value={version.percentage}
                                    />

                                </div>

                            ))}

                        </div>

                    ))

                )}

            </CardContent>

        </Card>
    );
}