import { lazy, Suspense } from "react";

import type {
    RouteObject,
} from "react-router-dom";

const GcpProjectsPage = lazy(
    () => import("./pages/GcpProjectsPage")
);

const GcpProjectDetailsPage = lazy(
    () => import("./pages/GcpProjectDetailsPage")
);

export const gcpProjectRoutes: RouteObject[] = [

    {
        path: "/gcp/projects",

        element: (

            <Suspense fallback={<div>Loading projects...</div>}>

                <GcpProjectsPage />

            </Suspense>
        ),
    },

    {
        path: "/gcp/projects/:accountId/:projectNumber",

        element: (

            <Suspense fallback={<div>Loading project...</div>}>

                <GcpProjectDetailsPage />

            </Suspense>
        ),
    },

];