import { lazy } from "react";

import type {
    RouteObject,
} from "react-router-dom";

const OracleTenanciesPage = lazy(
    () => import("./pages/OracleTenanciesPage"),
);

const OracleTenancyDetailsPage = lazy(
    () => import("./pages/OracleTenancyDetailsPage"),
);

export const oracleTenancyRoutes: RouteObject[] = [

    {
        path: "/oracle/tenancies",
        element: <OracleTenanciesPage />,
    },

    {
        path: "/oracle/tenancies/:tenancyId",
        element: <OracleTenancyDetailsPage />,
    },

];