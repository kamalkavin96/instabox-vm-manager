import { lazy } from "react";

import type { RouteObject } from "react-router-dom";

const OrganizationsPage = lazy(
    () => import("./pages/OrganizationsPage")
);

const OrganizationDetailsPage = lazy(
    () => import("./pages/OrganizationDetailsPage")
);

export const organizationRoutes: RouteObject[] = [

    {
        path: "instabox/organizations",
        element: <OrganizationsPage />,
    },

    {
        path: "instabox/organizations/:id",
        element: <OrganizationDetailsPage />,
    },

];