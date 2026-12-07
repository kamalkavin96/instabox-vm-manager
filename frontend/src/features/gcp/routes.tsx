import type { RouteObject } from "react-router-dom";

import { gcpOrganizationRoutes } from "./organizations";

import {
    gcpProjectRoutes,
} from "./projects";

export const gcpRoutes: RouteObject[] = [

    ...gcpOrganizationRoutes,
    ...gcpProjectRoutes,
    // ...gcpFolderRoutes,
    // ...gcpInstanceRoutes,
    // ...gcpStorageRoutes,
    // ...gcpCloudSqlRoutes,
];