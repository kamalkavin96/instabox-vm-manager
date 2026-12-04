import {
    Server,
    Building2,
    Network,
    Container,
    Terminal,
    FolderOpen,
    Activity,
} from "lucide-react";

import type {
    NavigationGroup,
} from "@/components/layout/sidebar/sidebar.types";

export const instaboxNavigation: NavigationGroup = {
    id: "instabox",
    title: "Instabox",
    icon: Server,

    items: [
        {
            id: "organizations",
            title: "Organizations",
            path: "/instabox/organizations",
            icon: Building2,
        },
        {
            id: "machines",
            title: "Virtual Machines",
            path: "/instabox/machines",
            icon: Server,
        },

        {
            id: "ports",
            title: "Ports",
            path: "/instabox/ports",
            icon: Network,
        },
        {
            id: "docker",
            title: "Docker",
            path: "/instabox/docker",
            icon: Container,
        },
        {
            id: "ssh",
            title: "SSH",
            path: "/instabox/ssh",
            icon: Terminal,
        },
        {
            id: "sftp",
            title: "File Manager",
            path: "/instabox/sftp",
            icon: FolderOpen,
        },
        {
            id: "monitoring",
            title: "Monitoring",
            path: "/instabox/monitoring",
            icon: Activity,
        },
    ],
};