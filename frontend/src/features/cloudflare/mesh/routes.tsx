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

const CloudflareMeshPage = lazy(

    () => import("./pages/CloudflareMeshPage")

);

const CloudflareMeshDetailsPage = lazy(

    () => import("./pages/CloudflareMeshDetailsPage")

);

function PageLoading() {

    return (

        <div className="space-y-4">

            <Skeleton className="h-20" />

            <Skeleton className="h-64" />

        </div>

    );
}

export const cloudflareMeshRoutes: RouteObject[] = [

    {

        path: "/cloudflare/mesh",

        element: (

            <Suspense fallback={<PageLoading />}>

                <CloudflareMeshPage />

            </Suspense>

        ),

    },

    {

        path: "/cloudflare/mesh/:accountId/:nodeId",

        element: (

            <Suspense fallback={<PageLoading />}>

                <CloudflareMeshDetailsPage />

            </Suspense>

        ),

    },

];