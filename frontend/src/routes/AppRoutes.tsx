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

import { organizationRoutes } from "@/features/instabox/organizations";
import { PortsPage } from "@/features/instabox/ports";
import { DockerPage } from "@/features/instabox/docker";

// File Manager
import FileManagerPage from "@/features/instabox/filemanager/pages/FileManagerPage";

// Cloudflare
import { cloudflareRoutes } from "@/features/cloudflare/routes";

// Hugging Face
import { huggingFaceAccountRoutes } from "@/features/huggingface/accounts";
import { huggingFaceSpaceRoutes } from "@/features/huggingface/spaces";
import { huggingFaceBucketRoutes } from "@/features/huggingface/buckets";

// Cloud Providers
import { oracleRoutes } from "@/features/oracle";
import { tailscaleRoutes } from "@/features/tailscale";
import { gcpRoutes } from "@/features/gcp";
import { awsRoutes } from "@/features/aws";

// Settings
import SettingsPage from "@/features/settings/pages/SettingsPage";

// Navigation
import {
    navigationGroups,
} from "@/components/layout/sidebar/sidebar.config";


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
   Provider Routes
========================================================= */

const providerRoutes = [
    ...organizationRoutes,

    ...cloudflareRoutes,

    ...huggingFaceAccountRoutes,
    ...huggingFaceSpaceRoutes,
    ...huggingFaceBucketRoutes,

    ...oracleRoutes,
    ...tailscaleRoutes,
    ...gcpRoutes,
    ...awsRoutes,
];


/* =========================================================
   Path Normalization
========================================================= */

function normalizeRoutePath(path: string): string {

    return `/${path.replace(/^\/+|\/+$/g, "")}`;

}


/* =========================================================
   Implemented Routes
========================================================= */

const implementedPaths = new Set<string>([

    "/",

    // Instabox
    "/instabox/machines",
    "/instabox/machines/:machineId",
    "/instabox/ports",
    "/instabox/docker",
    "/instabox/sftp",

    // Settings
    "/settings",

    // Automatically register all provider routes
    ...providerRoutes
        .map((route) => route.path)
        .filter((path): path is string => typeof path === "string")
        .map(normalizeRoutePath),

]);


/* =========================================================
   Application Routes
========================================================= */

export default function AppRoutes() {

    return (

        <Routes>

            <Route element={<AppLayout />}>

                {/* =========================================
                    Dashboard
                ========================================= */}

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


                {/* =========================================
                    Instabox - Ports
                ========================================= */}

                <Route
                    path="instabox/ports"
                    element={<PortsPage />}
                />


                {/* =========================================
                    Instabox - Docker
                ========================================= */}

                <Route
                    path="instabox/docker"
                    element={<DockerPage />}
                />


                {/* =========================================
                    Instabox - File Manager
                ========================================= */}

                <Route
                    path="instabox/sftp"
                    element={
                        <Suspense fallback={<PageLoading />}>
                            <FileManagerPage />
                        </Suspense>
                    }
                />


                {/* =========================================
                    Provider Routes
                ========================================= */}

                {providerRoutes.map((route) => (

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
                                !implementedPaths.has(
                                    normalizeRoutePath(item.path)
                                )
                        )

                        .map((item) => (

                            <Route
                                key={item.path}
                                path={normalizeRoutePath(item.path).slice(1)}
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