import { lazy } from "react";
import type { RouteObject } from "react-router-dom";

const OracleInstancesPage = lazy(
    () => import("./pages/OracleInstancesPage"),
);

const OracleInstanceDetailsPage = lazy(
    () => import("./pages/OracleInstanceDetailsPage"),
);

export const oracleInstanceRoutes: RouteObject[] = [

    {
        path: "/oracle/instances",
        element: <OracleInstancesPage />,
    },

    {
        path: "/oracle/instances/:tenancyId/:instanceId",
        element: <OracleInstanceDetailsPage />,
    },

];