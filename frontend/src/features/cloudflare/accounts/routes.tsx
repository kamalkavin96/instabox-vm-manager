import { lazy, Suspense } from "react";

import type { RouteObject } from "react-router-dom";

import { Loader2 } from "lucide-react";

const CloudflareAccountsPage = lazy(
    () => import("./pages/CloudflareAccountsPage")
);

const CloudflareAccountDetailsPage = lazy(
    () => import("./pages/CloudflareAccountDetailsPage")
);

function PageLoading() {
    return (
        <div className="flex min-h-64 items-center justify-center">

            <Loader2 className="size-7 animate-spin text-muted-foreground" />

        </div>
    );
}

export const cloudflareAccountRoutes: RouteObject[] = [

    {
        path: "/cloudflare/accounts",

        element: (
            <Suspense fallback={<PageLoading />}>
                <CloudflareAccountsPage />
            </Suspense>
        ),
    },

    {
        path: "/cloudflare/accounts/:accountId",

        element: (
            <Suspense fallback={<PageLoading />}>
                <CloudflareAccountDetailsPage />
            </Suspense>
        ),
    },
];