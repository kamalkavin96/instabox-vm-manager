import { lazy, Suspense } from "react";
import type { RouteObject } from "react-router-dom";

const TailscaleDevicesPage = lazy(
    () => import("./pages/TailscaleDevicesPage")
);

const TailscaleDeviceDetailsPage = lazy(
    () => import("./pages/TailscaleDeviceDetailsPage")
);

export const tailscaleDeviceRoutes: RouteObject[] = [
    {
        path: "/tailscale/devices",
        element: (
            <Suspense fallback={<div>Loading...</div>}>
                <TailscaleDevicesPage />
            </Suspense>
        ),
    },
    {
        path: "/tailscale/devices/:accountId/:deviceId",
        element: (
            <Suspense fallback={<div>Loading...</div>}>
                <TailscaleDeviceDetailsPage />
            </Suspense>
        ),
    },
];