import {
    Cloud,
    Users,
    Building2,
    FolderKanban,
    Server,
    Activity,
} from "lucide-react";

import type {
    NavigationGroup,
} from "@/components/layout/sidebar/sidebar.types";

import {
    AIVEN_PATHS,
} from "./constants/aiven.paths";


export const aivenNavigation: NavigationGroup = {

    id: "aiven",

    title: "Aiven",

    icon: Cloud,

    items: [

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
            title: "Services",
            path: AIVEN_PATHS.SERVICES,
            icon: Server,
        },
        {
            id: "monitoring",
            title: "Monitoring",
            path: "/aiven/monitoring",
            icon: Activity,
        },

    ],

};