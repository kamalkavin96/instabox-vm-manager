import {
    Cloud,
    Building2,
    FolderKanban,
} from "lucide-react";

import type {
    NavigationGroup,
} from "@/components/layout/sidebar/sidebar.types";

export const gcpNavigation: NavigationGroup = {

    id: "gcp",

    title: "Google Cloud",

    icon: Cloud,

    items: [

        {
            id: "gcp-organizations",

            title: "Organizations",

            path: "/gcp/organizations",

            icon: Building2,
        },

        {
            id: "gcp-projects",

            title: "Projects",

            path: "/gcp/projects",

            icon: FolderKanban,
        },

    ],
};