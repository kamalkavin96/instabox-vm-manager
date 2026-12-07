import {
    Network,
    Building2,
    Monitor,
    KeyRound,
    Globe,
    ShieldCheck,
    Users,
} from "lucide-react";

import type {
    NavigationGroup,
} from "@/components/layout/sidebar/sidebar.types";

export const tailscaleNavigation: NavigationGroup = {
    id: "tailscale",
    title: "Tailscale",
    icon: Network,

    items: [
        {
            id: "tailscale-accounts",
            title: "Accounts",
            path: "/tailscale/accounts",
            icon: Building2,
        },
        {
            id: "tailscale-devices",
            title: "Devices",
            path: "/tailscale/devices",
            icon: Monitor,
        },
        {
            id: "tailscale-auth-keys",
            title: "Auth Keys",
            path: "/tailscale/auth-keys",
            icon: KeyRound,
        },
        {
            id: "tailscale-dns",
            title: "DNS",
            path: "/tailscale/dns",
            icon: Globe,
        },
        {
            id: "tailscale-policies",
            title: "Access Policies",
            path: "/tailscale/policies",
            icon: ShieldCheck,
        },
        {
            id: "tailscale-users",
            title: "Users",
            path: "/tailscale/users",
            icon: Users,
        },
    ],
};