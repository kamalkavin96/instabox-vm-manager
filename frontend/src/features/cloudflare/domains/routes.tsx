import { lazy, Suspense } from "react";

import type {
    RouteObject,
} from "react-router-dom";

import {
    Skeleton,
} from "@/components/ui/skeleton";

const CloudflareDomainsPage = lazy(

    () => import("./pages/CloudflareDomainsPage")

);

const CloudflareDomainDetailsPage = lazy(

    () => import("./pages/CloudflareDomainDetailsPage")

);

function PageLoading() {

    return (

        <div className="space-y-4">

            <Skeleton className="h-20" />

            <Skeleton className="h-64" />

        </div>

    );
}

export const cloudflareDomainRoutes: RouteObject[] = [

    {

        path: "/cloudflare/domains",

        element: (

            <Suspense fallback={<PageLoading />}>

                <CloudflareDomainsPage />

            </Suspense>

        ),

    },

    {

        path: "/cloudflare/domains/:accountId/:domainName",

        element: (

            <Suspense fallback={<PageLoading />}>

                <CloudflareDomainDetailsPage />

            </Suspense>

        ),

    },

];