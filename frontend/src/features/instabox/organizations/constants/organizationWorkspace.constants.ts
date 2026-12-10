import {
    LayoutDashboard,
    Server,
    KeyRound,
    ChartNoAxesCombined,
    Activity,
    Settings,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import type {
    OrganizationTabId,
} from "../types/organizationWorkspace.types";

export const ORGANIZATION_LIST_PATH =
    "/instabox/organizations";

export const DEFAULT_ORGANIZATION_TAB: OrganizationTabId =
    "overview";

interface OrganizationTabConfig {
    id: OrganizationTabId;
    label: string;
    icon: LucideIcon;
    description: string;
}

export const ORGANIZATION_TABS: OrganizationTabConfig[] = [
    {
        id: "overview",
        label: "Overview",
        icon: LayoutDashboard,
        description: "Organization information and resource summary",
    },
    {
        id: "machines",
        label: "Machines",
        icon: Server,
        description: "Manage organization virtual machines",
    },
    {
        id: "secrets",
        label: "Secret Manager",
        icon: KeyRound,
        description: "Manage organization credentials and secrets",
    },
    {
        id: "usage",
        label: "Usage",
        icon: ChartNoAxesCombined,
        description: "Monitor resource consumption and quotas",
    },
    {
        id: "activity",
        label: "Activity",
        icon: Activity,
        description: "View organization activity and audit history",
    },
    {
        id: "settings",
        label: "Settings",
        icon: Settings,
        description: "Manage organization configuration",
    },
];

export function isOrganizationTab(
    value: string | null
): value is OrganizationTabId {

    return ORGANIZATION_TABS.some(
        (tab) => tab.id === value
    );
}