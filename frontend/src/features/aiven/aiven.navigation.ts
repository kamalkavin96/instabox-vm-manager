import {
    Cloud,
    LayoutDashboard,
    Building2,
    KeyRound,
    Users,
    FolderKanban,
    Server,
    Settings,
} from "lucide-react";

import type {
    NavigationGroup,
} from "@/components/layout/sidebar/sidebar.types";

import {
    AIVEN_SERVICES,
} from "./constants/aiven.constants";

import {
    AIVEN_PATHS,
    aivenPaths,
} from "./constants/aiven.paths";


export const aivenNavigation: NavigationGroup = {

    id: "aiven",

    title: "Aiven",

    icon: Cloud,

    items: [

        {
            id: "overview",
            title: "Overview",
            path: AIVEN_PATHS.OVERVIEW,
            icon: LayoutDashboard,
        },

        {
            id: "credentials",
            title: "Credentials",
            path: AIVEN_PATHS.CREDENTIALS,
            icon: KeyRound,
        },

        {
            id: "accounts",
            title: "Accounts",
            path: AIVEN_PATHS.ACCOUNTS,
            icon: Users,
        },

        {
            id: "organizations",
            title: "Organizations",
            path: AIVEN_PATHS.ORGANIZATIONS,
            icon: Building2,
        },

        {
            id: "projects",
            title: "Projects",
            path: AIVEN_PATHS.PROJECTS,
            icon: FolderKanban,
        },

        {
            id: "services",
            title: "All Services",
            path: AIVEN_PATHS.SERVICES,
            icon: Server,
        },

        ...AIVEN_SERVICES.map((service) => ({

            id: service.slug,

            title: service.label,

            path: aivenPaths.serviceType(service.slug),

            icon: service.icon,

        })),

        {
            id: "settings",
            title: "Settings",
            path: AIVEN_PATHS.SETTINGS,
            icon: Settings,
        },

    ],
};