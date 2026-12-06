import {
    lazy,
    Suspense,
} from "react";

import type {
    RouteObject,
} from "react-router-dom";

import {
    Skeleton,
} from "@/components/ui/skeleton";

const CloudflareTunnelsPage = lazy(
    () => import("./pages/CloudflareTunnelsPage")
);

const CloudflareTunnelDetailsPage = lazy(
    () => import("./pages/CloudflareTunnelDetailsPage")
);

const PageLoading = () => (

    <div className="space-y-4">

        <Skeleton className="h-16 w-full" />

        <Skeleton className="h-40 w-full" />

        <Skeleton className="h-64 w-full" />

    </div>
);

export const cloudflareTunnelRoutes: RouteObject[] = [

    {
        path: "/cloudflare/tunnels",

        element: (

            <Suspense fallback={<PageLoading />}>

                <CloudflareTunnelsPage />

            </Suspense>

        ),
    },

    {
        path: "/cloudflare/tunnels/:accountId/:tunnelId",

        element: (

            <Suspense fallback={<PageLoading />}>

                <CloudflareTunnelDetailsPage />

            </Suspense>

        ),
    },

];