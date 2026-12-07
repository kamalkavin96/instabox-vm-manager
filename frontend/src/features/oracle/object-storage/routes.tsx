import { lazy } from "react";

import type { RouteObject } from "react-router-dom";

const OracleObjectStoragePage = lazy(

    () => import("./pages/OracleObjectStoragePage"),

);

const OracleBucketDetailsPage = lazy(

    () => import("./pages/OracleBucketDetailsPage"),

);

export const oracleObjectStorageRoutes: RouteObject[] = [

    {

        path: "/oracle/object-storage",

        element: <OracleObjectStoragePage />,

    },

    {

        path: "/oracle/object-storage/:id",

        element: <OracleBucketDetailsPage />,

    },

];