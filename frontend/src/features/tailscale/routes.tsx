import type { RouteObject } from "react-router-dom";

import { tailscaleAccountRoutes } from "./accounts";
import { tailscaleDeviceRoutes } from "./devices";
import { tailscaleAuthKeyRoutes } from "./auth-keys";
import { tailscaleDnsRoutes } from "./dns";

export const tailscaleRoutes: RouteObject[] = [

    ...tailscaleAccountRoutes,
    ...tailscaleDeviceRoutes,
    ...tailscaleAuthKeyRoutes,
    ...tailscaleDnsRoutes,
];