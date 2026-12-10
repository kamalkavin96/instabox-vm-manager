import {
    ChartNoAxesCombined,
    Server,
    Cpu,
    MemoryStick,
    HardDrive,
    Network,
} from "lucide-react";

import OrganizationSection from
    "../components/OrganizationSection";

import type {
    OrganizationTabProps,
} from "../types/organizationWorkspace.types";

export default function OrganizationUsageTab({
    organization,
}: Readonly<OrganizationTabProps>) {

    const resources = [
        {
            label: "Virtual Machines",
            value: String(organization.machineCount ?? 0),
            icon: Server,
        },
        {
            label: "CPU Usage",
            value: "Not available",
            icon: Cpu,
        },
        {
            label: "Memory Usage",
            value: "Not available",
            icon: MemoryStick,
        },
        {
            label: "Storage Usage",
            value: "Not available",
            icon: HardDrive,
        },
        {
            label: "Network Usage",
            value: "Not available",
            icon: Network,
        },
    ];

    return (
        <div className="space-y-4">

            <OrganizationSection
                title="Resource Usage"
                description="Organization resource consumption"
                icon={ChartNoAxesCombined}
            >
                <div className="
                    grid grid-cols-1 gap-3
                    sm:grid-cols-2 xl:grid-cols-3
                ">
                    {resources.map((resource) => {

                        const Icon = resource.icon;

                        return (
                            <div
                                key={resource.label}
                                className="
                                    rounded-md border
                                    border-border p-4
                                "
                            >
                                <div className="
                                    flex items-center gap-2
                                    text-sm text-muted-foreground
                                ">
                                    <Icon className="size-4" />

                                    {resource.label}
                                </div>

                                <div className="
                                    mt-3 text-lg font-semibold
                                ">
                                    {resource.value}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </OrganizationSection>

            <OrganizationSection
                title="Plan and Quotas"
                description="Organization plan limits"
            >
                <p className="text-sm text-muted-foreground">
                    Usage and quota information will be displayed
                    after connecting the organization usage API.
                </p>
            </OrganizationSection>

        </div>
    );
}