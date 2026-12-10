import { cn } from "@/lib/utils";

import {
    ORGANIZATION_TABS,
} from "../constants/organizationWorkspace.constants";

import type {
    OrganizationTabId,
} from "../types/organizationWorkspace.types";

interface Props {
    activeTab: OrganizationTabId;
    onTabChange: (tab: OrganizationTabId) => void;
}

export default function OrganizationDetailsTabs({
    activeTab,
    onTabChange,
}: Readonly<Props>) {

    return (
        <nav
            aria-label="Organization navigation"
            className="
                shrink-0 overflow-x-auto
                border-b border-border
            "
        >
            <div className="flex min-w-max items-center gap-1">

                {ORGANIZATION_TABS.map((tab) => {

                    const Icon = tab.icon;

                    const active = activeTab === tab.id;

                    return (
                        <button
                            key={tab.id}
                            type="button"
                            title={tab.description}
                            aria-current={active ? "page" : undefined}
                            onClick={() => onTabChange(tab.id)}
                            className={cn(
                                "relative flex items-center gap-2",
                                "whitespace-nowrap px-4 py-3",
                                "text-sm font-medium",
                                "transition-colors",
                                "border-b-2",
                                "focus-visible:outline-none",
                                "focus-visible:ring-2",
                                "focus-visible:ring-inset",
                                "focus-visible:ring-ring",

                                active
                                    ? "border-primary text-primary"
                                    : [
                                        "border-transparent",
                                        "text-muted-foreground",
                                        "hover:text-foreground",
                                        "hover:bg-muted/40",
                                    ].join(" ")
                            )}
                        >
                            <Icon className="size-4" />

                            {tab.label}

                        </button>
                    );
                })}

            </div>
        </nav>
    );
}