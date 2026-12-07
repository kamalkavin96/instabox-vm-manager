import type { RouteObject } from "react-router-dom";

import TailscaleAccountsPage
    from "./pages/TailscaleAccountsPage";

import TailscaleAccountDetailsPage
    from "./pages/TailscaleAccountDetailsPage";

export const tailscaleAccountRoutes: RouteObject[] = [

    {
        path: "/tailscale/accounts",
        element: <TailscaleAccountsPage />,
    },

    {
        path: "/tailscale/accounts/:accountId",
        element: <TailscaleAccountDetailsPage />,
    },
];