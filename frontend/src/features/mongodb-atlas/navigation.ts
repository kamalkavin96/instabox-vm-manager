import {
    Database,
    Building2,
    FolderTree,
    Server,
    KeyRound,
} from "lucide-react";

import type {
    NavigationGroup,
} from "@/components/layout/sidebar/sidebar.types";

import {
    ATLAS_ROUTES,
} from "./common/constants/atlas.routes";


export const mongodbAtlasNavigation: NavigationGroup = {

    id: "mongodb-atlas",

    title: "MongoDB Atlas",

    icon: Database,

    items: [

        {
            id: "accounts",
            title: "Accounts",
            path: ATLAS_ROUTES.ACCOUNTS,
            icon: KeyRound,
        },

        {
            id: "organizations",
            title: "Organizations",
            path: ATLAS_ROUTES.ORGANIZATIONS,
            icon: Building2,
        },

        {
            id: "projects",
            title: "Projects",
            path: ATLAS_ROUTES.PROJECTS,
            icon: FolderTree,
        },

        {
            id: "clusters",
            title: "Clusters",
            path: ATLAS_ROUTES.CLUSTERS,
            icon: Server,
        },

    ],

};