import { lazy, Suspense } from "react";

import type { RouteObject } from "react-router-dom";

const TailscaleAuthKeysPage = lazy(
    () => import("./pages/TailscaleAuthKeysPage")
);

const TailscaleAuthKeyDetailsPage = lazy(
    () => import("./pages/TailscaleAuthKeyDetailsPage")
);

export const tailscaleAuthKeyRoutes: RouteObject[] = [
    {
        path: "/tailscale/auth-keys",
        element: (
            <Suspense fallback={<div>Loading...</div>}>
                <TailscaleAuthKeysPage />
            </Suspense>
        ),
    },
    {
        path: "/tailscale/auth-keys/:accountId/:keyId",
        element: (
            <Suspense fallback={<div>Loading...</div>}>
                <TailscaleAuthKeyDetailsPage />
            </Suspense>
        ),
    },
];