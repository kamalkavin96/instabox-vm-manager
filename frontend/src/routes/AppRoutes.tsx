import { Suspense } from "react";

import {
    Routes,
    Route,
} from "react-router-dom";

import { Loader2 } from "lucide-react";

import AppLayout from "@/components/layout/AppLayout";
import AppPageHeader from "@/components/common/AppPageHeader";

// Dashboard
import DashboardPage from "@/features/dashboard/pages/DashboardPage";

// Instabox
import MachinesPage from "@/features/instabox/machines/pages/MachinesPage";
import MachineDetailsPage from "@/features/instabox/machines/pages/MachineDetailsPage";

import {
    organizationRoutes,
} from "@/features/instabox/organizations";

// Cloudflare
import WorkersPage from "@/features/cloudflare/workers/pages/CloudflareWorkersPage";

// Settings
import SettingsPage from "@/features/settings/pages/SettingsPage";

// Navigation
import {
    navigationGroups,
} from "@/components/layout/sidebar/sidebar.config";

import { PortsPage } from "@/features/instabox/ports";
import { DockerPage } from "@/features/instabox/docker";

import { huggingFaceAccountRoutes } from "@/features/huggingface/accounts";

import { huggingFaceSpaceRoutes } from "@/features/huggingface/spaces";

import {
    huggingFaceBucketRoutes,
} from "@/features/huggingface/buckets";

import { cloudflareRoutes } from "@/features/cloudflare/routes";
import { oracleRoutes } from "@/features/oracle";

import { tailscaleRoutes } from "@/features/tailscale";

import { gcpRoutes } from "@/features/gcp";

import { awsRoutes } from "@/features/aws";


/* =========================================================
   Placeholder Page
========================================================= */

interface PlaceholderPageProps {
    title: string;
    provider: string;
}

function PlaceholderPage({
    title,
    provider,
}: Readonly<PlaceholderPageProps>) {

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


/* =========================================================
   Page Loading
========================================================= */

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


/* =========================================================
   Implemented Routes
========================================================= */

const implementedPaths = new Set([
    "/instabox/machines",
    "/instabox/machines/:machineId",
    "/instabox/ports",
    "/instabox/docker",
    "/cloudflare/workers",
    "/huggingface/buckets",
    "/settings",

    ...organizationRoutes.map(
        (route) => `/${route.path}`
    ),
]);


/* =========================================================
   Application Routes
========================================================= */

export default function AppRoutes() {

    return (

        <Routes>

            <Route element={<AppLayout />}>

                {/* Dashboard */}

                <Route
                    index
                    element={<DashboardPage />}
                />


                {/* =========================================
                    Instabox - Machines
                ========================================= */}

                <Route
                    path="instabox/machines"
                    element={<MachinesPage />}
                />

                <Route
                    path="instabox/machines/:machineId"
                    element={<MachineDetailsPage />}
                />

                <Route
                    path="instabox/ports"
                    element={<PortsPage />}
                />

                <Route
                    path="instabox/docker"
                    element={<DockerPage />}
                />


                {/* =========================================
                    Instabox - Organizations
                ========================================= */}

                {organizationRoutes.map((route) => (

                    <Route
                        key={route.path}
                        path={route.path}
                        element={
                            <Suspense fallback={<PageLoading />}>
                                {route.element}
                            </Suspense>
                        }
                    />

                ))}


                {/* =========================================
                    Cloudflare
                ========================================= */}

               

                {cloudflareRoutes.map((route) => (
                    <Route
                        key={route.path}
                        path={route.path}
                        element={
                            <Suspense fallback={<PageLoading />}>
                                {route.element}
                            </Suspense>
                        }
                    />
                ))}


                {/* =========================================
                    Hugging Face
                ========================================= */}

                {huggingFaceAccountRoutes.map((route) => (
                    <Route
                        key={route.path}
                        path={route.path}
                        element={
                            <Suspense fallback={<PageLoading />}>
                                {route.element}
                            </Suspense>
                        }
                    />
                ))}

                {huggingFaceSpaceRoutes.map((route) => (
                    <Route
                        key={route.path}
                        path={route.path}
                        element={
                            <Suspense fallback={<PageLoading />}>
                                {route.element}
                            </Suspense>
                        }
                    />
                ))}

                {huggingFaceBucketRoutes.map(route => (

                    <Route
                        key={route.path}
                        path={route.path}
                        element={route.element}
                    />

                ))}

                {/* =========================================
                    Oracle
                ========================================= */}

               

                {oracleRoutes.map((route) => (
                    <Route
                        key={route.path}
                        path={route.path}
                        element={
                            <Suspense fallback={<PageLoading />}>
                                {route.element}
                            </Suspense>
                        }
                    />
                ))}




                {/* =========================================
                    Tailscale
                ========================================= */}


                {tailscaleRoutes.map((route) => (
                    <Route
                        key={route.path}
                        path={route.path}
                        element={
                            <Suspense fallback={<PageLoading />}>
                                {route.element}
                            </Suspense>
                        }
                    />
                ))}

                {/* =========================================
                    GCP
                ========================================= */}


                {gcpRoutes.map((route) => (
                    <Route
                        key={route.path}
                        path={route.path}
                        element={
                            <Suspense fallback={<PageLoading />}>
                                {route.element}
                            </Suspense>
                        }
                    />
                ))}


                {/* =========================================
                    AWS
                ========================================= */}


                {awsRoutes.map((route) => (
                    <Route
                        key={route.path}
                        path={route.path}
                        element={
                            <Suspense fallback={<PageLoading />}>
                                {route.element}
                            </Suspense>
                        }
                    />
                ))}



                {/* =========================================
                    Application Settings
                ========================================= */}

                <Route
                    path="settings"
                    element={<SettingsPage />}
                />


                {/* =========================================
                    Unimplemented Feature Routes
                ========================================= */}

                {navigationGroups.flatMap((group) =>

                    group.items

                        .filter(
                            (item) =>
                                !implementedPaths.has(item.path)
                        )

                        .map((item) => (

                            <Route
                                key={item.path}
                                path={item.path.slice(1)}
                                element={
                                    <PlaceholderPage
                                        title={item.title}
                                        provider={group.title}
                                    />
                                }
                            />

                        ))

                )}


                {/* =========================================
                    Page Not Found
                ========================================= */}

                <Route
                    path="*"
                    element={
                        <AppPageHeader
                            title="Page Not Found"
                            subtitle="The requested page does not exist."
                        />
                    }
                />

            </Route>

        </Routes>

    );

}