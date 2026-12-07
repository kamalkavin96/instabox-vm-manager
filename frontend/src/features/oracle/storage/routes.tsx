import { lazy } from "react";

import type { RouteObject } from "react-router-dom";

const OracleStoragePage = lazy(

    () => import("./pages/OracleStoragePage"),

);

const OracleStorageDetailsPage = lazy(

    () => import("./pages/OracleStorageDetailsPage"),

);

export const oracleStorageRoutes: RouteObject[] = [

    {
        path: "/oracle/storage",
        element: <OracleStoragePage />,
    },

    {
        path: "/oracle/storage/:tenancyId/:resourceId",
        element: <OracleStorageDetailsPage />,
    },

];