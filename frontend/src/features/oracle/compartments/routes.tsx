import { lazy } from "react";
import type { RouteObject } from "react-router-dom";

const OracleCompartmentsPage = lazy(
    () => import("./pages/OracleCompartmentsPage"),
);

const OracleCompartmentDetailsPage = lazy(
    () => import("./pages/OracleCompartmentDetailsPage"),
);

export const oracleCompartmentRoutes: RouteObject[] = [

    {
        path: "/oracle/compartments",
        element: <OracleCompartmentsPage />,
    },

    {
        path: "/oracle/compartments/:tenancyId/:compartmentId",
        element: <OracleCompartmentDetailsPage />,
    },

];