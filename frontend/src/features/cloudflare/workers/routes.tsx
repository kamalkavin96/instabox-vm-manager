import { lazy, Suspense } from "react";

import type {
    RouteObject,
} from "react-router-dom";

import { Loader2 } from "lucide-react";

const CloudflareWorkersPage = lazy(
    () => import("./pages/CloudflareWorkersPage")
);

const CloudflareWorkerDetailsPage = lazy(
    () => import("./pages/CloudflareWorkerDetailsPage")
);

function PageLoading() {

    return (
        <div className="flex min-h-64 items-center justify-center">

            <Loader2 className="size-7 animate-spin text-muted-foreground" />

        </div>
    );
}

export const cloudflareWorkerRoutes: RouteObject[] = [

    {
        path: "/cloudflare/workers",

        element: (
            <Suspense fallback={<PageLoading />}>
                <CloudflareWorkersPage />
            </Suspense>
        ),
    },

    {
        path: "/cloudflare/workers/:accountId/:workerId",

        element: (
            <Suspense fallback={<PageLoading />}>
                <CloudflareWorkerDetailsPage />
            </Suspense>
        ),
    },

];