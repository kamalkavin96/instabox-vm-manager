import { lazy } from "react";

import type { RouteObject } from "react-router-dom";

const OracleHeatWavePage = lazy(
    () => import("./pages/OracleHeatWavePage"),
);

const OracleHeatWaveDetailsPage = lazy(
    () => import("./pages/OracleHeatWaveDetailsPage"),
);

export const oracleHeatWaveRoutes: RouteObject[] = [

    {
        path: "/oracle/heatwave",
        element: <OracleHeatWavePage />,
    },

    {
        path: "/oracle/heatwave/:tenancyId/:dbSystemId",
        element: <OracleHeatWaveDetailsPage />,
    },

];