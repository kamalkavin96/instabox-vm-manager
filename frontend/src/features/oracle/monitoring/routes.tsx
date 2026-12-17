import { lazy } from "react";

import type {
    RouteObject,
} from "react-router-dom";

const MonitoringPage = lazy(
    () => import("./pages/MonitoringPage")
);

export const oracleMonitoringRoutes: RouteObject[] = [
    {
        path: "/oracle/monitoring",
        element: <MonitoringPage />,
    },
];