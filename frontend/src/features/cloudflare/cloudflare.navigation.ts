import {
    Cloud,
    Zap,
    Globe,
    Building2,
    Network,
    Database,
    HardDrive,
} from "lucide-react";

import type {
    NavigationGroup,
} from "@/components/layout/sidebar/sidebar.types";

export const cloudflareNavigation: NavigationGroup = {
    id: "cloudflare",
    title: "Cloudflare",
    icon: Cloud,

    items: [
        {
            id: "accounts",
            title: "Accounts",
            path: "/cloudflare/accounts",
            icon: Building2,
        },
        {
            id: "workers",
            title: "Workers",
            path: "/cloudflare/workers",
            icon: Zap,
        },
        {
            id: "domains",
            title: "Domains",
            path: "/cloudflare/domains",
            icon: Globe,
        },
        {
            id: "tunnels",
            title: "Tunnels",
            path: "/cloudflare/tunnels",
            icon: Network,
        },
        {
            id: "r2",
            title: "R2 Storage",
            path: "/cloudflare/r2",
            icon: HardDrive,
        },
        {
            id: "d1",
            title: "D1 Databases",
            path: "/cloudflare/d1",
            icon: Database,
        },
    ],
};