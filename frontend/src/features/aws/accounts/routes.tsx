import { lazy, Suspense } from "react";

import type { RouteObject } from "react-router-dom";

import { Loader2 } from "lucide-react";

const AwsAccountsPage = lazy(
    () => import("./pages/AwsAccountsPage")
);

const AwsAccountDetailsPage = lazy(
    () => import("./pages/AwsAccountDetailsPage")
);

const fallback = (

    <div className="flex justify-center py-16">

        <Loader2 className="size-7 animate-spin" />

    </div>
);

export const awsAccountRoutes: RouteObject[] = [

    {
        path: "/aws/accounts",
        element: (

            <Suspense fallback={fallback}>

                <AwsAccountsPage />

            </Suspense>
        ),
    },

    {
        path: "/aws/accounts/:accountId",
        element: (

            <Suspense fallback={fallback}>

                <AwsAccountDetailsPage />

            </Suspense>
        ),
    },
];