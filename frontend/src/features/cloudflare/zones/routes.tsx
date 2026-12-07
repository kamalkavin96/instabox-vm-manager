import {
    lazy,
    Suspense,
} from "react";

import type {
    RouteObject,
} from "react-router-dom";

import { Skeleton } from "@/components/ui/skeleton";

const CloudflareZonesPage = lazy(
    () => import("./pages/CloudflareZonesPage")
);

const CloudflareZoneDetailsPage = lazy(
    () => import("./pages/CloudflareZoneDetailsPage")
);

const PageLoading = () => (

    <div className="space-y-4">

        <Skeleton className="h-16 w-full" />

        <Skeleton className="h-40 w-full" />

        <Skeleton className="h-64 w-full" />

    </div>

);

export const cloudflareZoneRoutes: RouteObject[] = [

    {
        path: "/cloudflare/zones",

        element: (

            <Suspense fallback={<PageLoading />}>

                <CloudflareZonesPage />

            </Suspense>

        ),
    },

    {
        path: "/cloudflare/zones/:accountId/:zoneId",

        element: (

            <Suspense fallback={<PageLoading />}>

                <CloudflareZoneDetailsPage />

            </Suspense>

        ),
    },

];