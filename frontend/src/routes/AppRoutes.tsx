import { lazy, Suspense } from "react";

import {
    Routes,
    Route,
    type RouteObject,
} from "react-router-dom";

import { Loader2 } from "lucide-react";

import AppLayout from "@/components/layout/AppLayout";
import AppPageHeader from "@/components/common/AppPageHeader";

import { navigationGroups } from
    "@/components/layout/sidebar/sidebar.config";

import { organizationRoutes } from "@/features/instabox/organizations";
import { cloudflareRoutes } from "@/features/cloudflare/routes";

import { huggingFaceAccountRoutes } from "@/features/huggingface/accounts";
import { huggingFaceSpaceRoutes } from "@/features/huggingface/spaces";
import { huggingFaceBucketRoutes } from "@/features/huggingface/buckets";

import { oracleRoutes } from "@/features/oracle";
import { tailscaleRoutes } from "@/features/tailscale";
import { gcpRoutes } from "@/features/gcp";
import { awsRoutes } from "@/features/aws";
import { aivenRoutes } from "@/features/aiven";
import MonitoringPage from "@/features/instabox/pages/MonitoringPage";
import { mongodbAtlasRoutes } from "@/features/mongodb-atlas/routes";


// Lazy-loaded pages

const DashboardPage = lazy(
    () => import("@/features/dashboard/pages/DashboardPage")
);

const MachinesPage = lazy(
    () => import("@/features/instabox/machines/pages/MachinesPage")
);

const MachineDetailsPage = lazy(
    () => import("@/features/instabox/machines/pages/MachineDetailsPage")
);

const FileManagerPage = lazy(
    () => import("@/features/instabox/filemanager/pages/FileManagerPage")
);

const PortsPage = lazy(
    () => import("@/features/instabox/ports")
        .then((module) => ({ default: module.PortsPage }))
);

const DockerPage = lazy(
    () => import("@/features/instabox/docker")
        .then((module) => ({ default: module.DockerPage }))
);

const SettingsPage = lazy(
    () => import("@/features/settings/pages/SettingsPage")
);


// Shared page states

function PageLoading() {

    return (
        <div
            role="status"
            className="
                flex min-h-72 flex-col
                items-center justify-center gap-3
            "
        >
            <Loader2 className="size-6 animate-spin text-primary" />

            <span className="text-sm text-muted-foreground">
                Loading page...
            </span>
        </div>
    );
}


function PlaceholderPage({
    title,
    provider,
}: Readonly<{
    title: string;
    provider: string;
}>) {

    return (
        <>
            <AppPageHeader
                title={title}
                subtitle={`Manage ${title.toLowerCase()}`}
                breadcrumb={`${provider} / ${title}`}
            />

            <div className="
                flex min-h-72 items-center justify-center
                rounded-md border border-dashed
                text-muted-foreground
            ">
                Feature coming soon
            </div>
        </>
    );
}


function NotFoundPage() {

    return (
        <AppPageHeader
            title="Page Not Found"
            subtitle="The requested page does not exist."
        />
    );
}


// Route configuration

const applicationRoutes: RouteObject[] = [

    {
        index: true,
        element: <DashboardPage />,
    },
    {
        path: "instabox/machines",
        element: <MachinesPage />,
    },
    {
        path: "instabox/machines/:machineId",
        element: <MachineDetailsPage />,
    },
    {
        path: "instabox/ports",
        element: <PortsPage />,
    },
    {
        path: "instabox/docker",
        element: <DockerPage />,
    },
    {
        path: "instabox/sftp",
        element: <FileManagerPage />,
    },
    {
        path: "instabox/monitoring",
        element: <MonitoringPage />,
    },

    ...organizationRoutes,

    ...cloudflareRoutes,

    ...huggingFaceAccountRoutes,
    ...huggingFaceSpaceRoutes,
    ...huggingFaceBucketRoutes,

    ...oracleRoutes,

    ...tailscaleRoutes,

    ...gcpRoutes,

    ...awsRoutes,

    ...aivenRoutes,

    ...mongodbAtlasRoutes,
    

    {
        path: "settings",
        element: <SettingsPage />,
    },

];


function normalizePath(path: string): string {

    return path.replace(/^\/+|\/+$/g, "");
}


const implementedPaths = new Set(
    applicationRoutes.flatMap((route) =>

        typeof route.path === "string"
            ? [normalizePath(route.path)]
            : route.index
                ? [""]
                : []

    )
);


const placeholderRoutes: RouteObject[] =
    navigationGroups.flatMap((group) =>

        group.items.flatMap((item) => {

            const path = normalizePath(item.path);

            if (implementedPaths.has(path)) {
                return [];
            }

            implementedPaths.add(path);

            return [{
                path,
                element: (
                    <PlaceholderPage
                        title={item.title}
                        provider={group.title}
                    />
                ),
            }];

        })

    );


const routes: RouteObject[] = [

    ...applicationRoutes,

    ...placeholderRoutes,

    {
        path: "*",
        element: <NotFoundPage />,
    },

];


function renderRoute(route: RouteObject, index: number) {

    const key = route.id ?? route.path ?? `route-${index}`;

    const element = (
        <Suspense fallback={<PageLoading />}>
            {route.element}
        </Suspense>
    );

    if (route.index) {

        return (
            <Route
                key={key}
                index
                element={element}
            />
        );
    }

    return (
        <Route
            key={key}
            path={route.path}
            element={element}
        >
            {route.children?.map(renderRoute)}
        </Route>
    );
}


export default function AppRoutes() {

    return (
        <Routes>
            <Route element={<AppLayout />}>
                {routes.map(renderRoute)}
            </Route>
        </Routes>
    );
}