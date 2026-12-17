// ATLAS_DELETE_RESULT_PROVIDER

import AtlasDeleteResultProvider
    from "./common/components/AtlasDeleteResultProvider";

import { Outlet as AtlasSyncOutlet } from "react-router-dom";

import AtlasSyncProvider
    from "./common/components/AtlasSyncProvider";

import {
    lazy,
    Suspense,
} from "react";

import type {
    ReactNode,
} from "react";

import {
    Navigate,
} from "react-router-dom";

import type {
    RouteObject,
} from "react-router-dom";

import {
    Skeleton,
} from "@/components/ui/skeleton";

import {
    ATLAS_ROUTES,
} from "./common/constants/atlas.routes";


// ==================================================
// ACCOUNT PAGES
// ==================================================

const AtlasAccountsPage = lazy(

    () => import(
        "./accounts/pages/AtlasAccountsPage"
    )

);

const AtlasAccountDetailsPage = lazy(

    () => import(
        "./accounts/pages/AtlasAccountDetailsPage"
    )

);


// ==================================================
// ORGANIZATION PAGES
// ==================================================

const AtlasOrganizationsPage = lazy(

    () => import(
        "./organizations/pages/AtlasOrganizationsPage"
    )

);

const AtlasOrganizationDetailsPage = lazy(

    () => import(
        "./organizations/pages/AtlasOrganizationDetailsPage"
    )

);


// ==================================================
// PROJECT PAGES
// ==================================================

const AtlasProjectsPage = lazy(

    () => import(
        "./projects/pages/AtlasProjectsPage"
    )

);

const AtlasProjectDetailsPage = lazy(

    () => import(
        "./projects/pages/AtlasProjectDetailsPage"
    )

);


// ==================================================
// CLUSTER PAGES
// ==================================================

const AtlasClustersPage = lazy(

    () => import(
        "./clusters/pages/AtlasClustersPage"
    )

);

const AtlasClusterDetailsPage = lazy(

    () => import(
        "./clusters/pages/AtlasClusterDetailsPage"
    )

);


// ==================================================
// LOADING FALLBACK
// ==================================================

function AtlasRouteLoading() {

    return (

        <div className="space-y-6">

            <div className="space-y-2">

                <Skeleton className="h-8 w-64" />

                <Skeleton className="h-4 w-96 max-w-full" />

            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                {Array.from({ length: 4 }).map(
                    (_, index) => (

                        <Skeleton
                            key={index}
                            className="h-28 rounded-lg"
                        />

                    )
                )}

            </div>

            <Skeleton className="h-12 w-full" />

            <Skeleton className="h-96 w-full rounded-lg" />

        </div>

    );

}


// ==================================================
// SUSPENSE WRAPPER
// ==================================================

function withSuspense(element: ReactNode) {

    return (

        <Suspense fallback={<AtlasRouteLoading />}>

            {element}

        </Suspense>

    );

}


// ==================================================
// MONGODB ATLAS ROUTES
// ==================================================

const mongodbAtlasChildRoutes: RouteObject[] = [

    // Default redirect

    {
        path: ATLAS_ROUTES.ROOT,

        element: (

            <Navigate

                to={ATLAS_ROUTES.ACCOUNTS}

                replace

            />

        ),
    },


    // Accounts

    {
        path: ATLAS_ROUTES.ACCOUNTS,

        element: withSuspense(
            <AtlasAccountsPage />
        ),
    },

    {
        path: `${ATLAS_ROUTES.ACCOUNTS}/:accountId`,

        element: withSuspense(
            <AtlasAccountDetailsPage />
        ),
    },


    // Organizations

    {
        path: ATLAS_ROUTES.ORGANIZATIONS,

        element: withSuspense(
            <AtlasOrganizationsPage />
        ),
    },

    {
        path: `${ATLAS_ROUTES.ORGANIZATIONS}/:organizationId`,

        element: withSuspense(
            <AtlasOrganizationDetailsPage />
        ),
    },


    // Projects

    {
        path: ATLAS_ROUTES.PROJECTS,

        element: withSuspense(
            <AtlasProjectsPage />
        ),
    },

    {
        path: `${ATLAS_ROUTES.PROJECTS}/:projectId`,

        element: withSuspense(
            <AtlasProjectDetailsPage />
        ),
    },


    // Clusters

    {
        path: ATLAS_ROUTES.CLUSTERS,

        element: withSuspense(
            <AtlasClustersPage />
        ),
    },

    {
        path: `${ATLAS_ROUTES.CLUSTERS}/:clusterId`,

        element: withSuspense(
            <AtlasClusterDetailsPage />
        ),
    },

];

// ATLAS_SYNC_PROVIDER_ROUTE

export const mongodbAtlasRoutes: RouteObject[] = [

    {
        element: (

            <AtlasSyncProvider>

                <AtlasDeleteResultProvider>

                    <AtlasSyncOutlet />

                </AtlasDeleteResultProvider>

            </AtlasSyncProvider>

        ),

        children: mongodbAtlasChildRoutes,

    },

];
