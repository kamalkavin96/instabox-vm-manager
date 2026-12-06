import type { RouteObject } from "react-router-dom";

import { cloudflareAccountRoutes } from "./accounts/routes";

import {
    cloudflareWorkerRoutes,
} from "./workers/routes";

import {
    cloudflareTunnelRoutes,
} from "@/features/cloudflare/tunnels";

export const cloudflareRoutes: RouteObject[] = [

    ...cloudflareAccountRoutes,

    ...cloudflareWorkerRoutes,

    ...cloudflareTunnelRoutes,

    // ...cloudflareZoneRoutes,

    // ...cloudflareDnsRecordRoutes,

];