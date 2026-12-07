import { lazy, Suspense } from "react";
import type { RouteObject } from "react-router-dom";

const GcpOrganizationsPage = lazy(
    () => import("./pages/GcpOrganizationsPage")
);

const GcpAccountDetailsPage = lazy(
    () => import("./pages/GcpAccountDetailsPage")
);

const GcpOrganizationDetailsPage = lazy(
    () => import("./pages/GcpOrganizationDetailsPage")
);

export const gcpOrganizationRoutes: RouteObject[] = [

    {
        path: "/gcp/organizations",
        element: (
            <Suspense fallback={<div>Loading...</div>}>
                <GcpOrganizationsPage />
            </Suspense>
        ),
    },

    {
        path: "/gcp/organizations/accounts/:accountId",
        element: (
            <Suspense fallback={<div>Loading...</div>}>
                <GcpAccountDetailsPage />
            </Suspense>
        ),
    },

    {
        path: "/gcp/organizations/:accountId/:organizationId",
        element: (
            <Suspense fallback={<div>Loading...</div>}>
                <GcpOrganizationDetailsPage />
            </Suspense>
        ),
    },
];