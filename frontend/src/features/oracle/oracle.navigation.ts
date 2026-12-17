import {
    Cloud,
    Building2,
    FolderTree,
    Server,
    Database,
    HardDrive,
    DatabaseZap,
    Activity,
} from "lucide-react";

import type {
    NavigationGroup,
} from "@/components/layout/sidebar/sidebar.types";

export const oracleNavigation: NavigationGroup = {
    id: "oracle",
    title: "Oracle",
    icon: Cloud,

    items: [
        {
            id: "tenancies",
            title: "Tenancies",
            path: "/oracle/tenancies",
            icon: Building2,
        },
        {
            id: "compartments",
            title: "Compartments",
            icon: FolderTree,
            path: "/oracle/compartments",
        },
        {
            id: "instances",
            title: "Compute Instances",
            icon: Server,
            path: "/oracle/instances",
        },
        {
            id: "storage",
            title: "Volumes",
            path: "/oracle/storage",
            icon: HardDrive,
        },
        {
            id: "heatwave",
            title: "MySQL HeatWave",
            icon: Database,
            path: "/oracle/heatwave",
        },
        {
            id: "object-storage",
            title: "Object Storage",
            path: "/oracle/object-storage",
            icon: DatabaseZap,
        },
        {
            id: "monitoring",
            title: "Monitoring",
            path: "/oracle/monitoring",
            icon: Activity,
        },
    ],
};