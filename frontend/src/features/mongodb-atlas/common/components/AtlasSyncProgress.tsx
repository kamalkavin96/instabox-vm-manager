import {
    useEffect,
    useState,
} from "react";

import {
    RefreshCw,
    CloudDownload,
    Database,
} from "lucide-react";

import {
    formatAtlasDuration,
} from "../utils/atlasFormat.utils";

import type {
    AtlasSyncOperation,
} from "../types/atlasSyncResult.types";

interface Props {

    operation: AtlasSyncOperation;
}

export default function AtlasSyncProgress({
    operation,
}: Props) {

    const [now, setNow] =
        useState(Date.now);

    useEffect(() => {

        const timer = window.setInterval(
            () => setNow(Date.now()),
            1000,
        );

        return () => window.clearInterval(timer);

    }, []);

    const elapsed = Math.max(
        0,
        now - operation.startedAt,
    );

    return (
        <div
            className="space-y-6 py-6"
            role="status"
            aria-live="polite"
        >

            <div className="space-y-3 text-center">

                <RefreshCw className="mx-auto size-12 animate-spin text-primary" />

                <h3 className="text-lg font-semibold">

                    Synchronization in Progress

                </h3>

                <p className="text-sm text-muted-foreground">

                    {operation.title}

                </p>

            </div>

            <div
                role="progressbar"
                aria-label="Synchronization in progress"
                className="overflow-hidden rounded-full bg-muted"
            >

                <div className="h-2 w-full animate-pulse rounded-full bg-primary/60" />

            </div>

            <div className="grid gap-3 sm:grid-cols-2">

                <div className="space-y-2 rounded-lg border p-4">

                    <CloudDownload className="size-5 text-muted-foreground" />

                    <p className="font-medium">

                        MongoDB Atlas

                    </p>

                    <p className="text-xs text-muted-foreground">

                        Retrieve resource information.

                    </p>

                </div>

                <div className="space-y-2 rounded-lg border p-4">

                    <Database className="size-5 text-muted-foreground" />

                    <p className="font-medium">

                        Local Inventory

                    </p>

                    <p className="text-xs text-muted-foreground">

                        Reconcile saved resource information.

                    </p>

                </div>

            </div>

            <div className="text-center">

                <p className="text-xs text-muted-foreground">

                    Elapsed Time

                </p>

                <p className="mt-1 text-xl font-semibold tabular-nums">

                    {formatAtlasDuration(elapsed)}

                </p>

            </div>

            <p className="text-center text-xs text-muted-foreground">

                Waiting for the backend response.
                Exact completion percentage is not available.

            </p>

        </div>
    );
}
