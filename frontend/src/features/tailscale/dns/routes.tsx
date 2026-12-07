import { lazy, Suspense } from "react";

import type { RouteObject } from "react-router-dom";

const TailscaleDnsPage = lazy(
    () => import("./pages/TailscaleDnsPage")
);

const TailscaleDnsDetailsPage = lazy(
    () => import("./pages/TailscaleDnsDetailsPage")
);

export const tailscaleDnsRoutes: RouteObject[] = [

    {
        path: "/tailscale/dns",
        element: (
            <Suspense fallback={<div>Loading...</div>}>
                <TailscaleDnsPage />
            </Suspense>
        ),
    },

    {
        path: "/tailscale/dns/:accountId",
        element: (
            <Suspense fallback={<div>Loading...</div>}>
                <TailscaleDnsDetailsPage />
            </Suspense>
        ),
    },
];