import {
    ShieldCheck,
    CalendarClock,
    Tags,
} from "lucide-react";

import {
    AppSectionCard,
} from "@/components/common/AppSectionCard";

import {
    AppKeyValueTable,
} from "@/components/common/AppKeyValueTable";

import {
    AppJsonViewer,
} from "@/components/common/AppJsonViewer";

import {
    AppStatusBadge,
} from "@/components/common/AppStatusBadge";

import type {
    AivenService,
} from "../types/aivenService.types";


interface ServiceConfigurationTabProps {
    service: AivenService;
}


export function ServiceConfigurationTab({
    service,
}: ServiceConfigurationTabProps) {

    const protection =
        service.terminationProtection;


    return (
        <div className="space-y-4">

            <AppSectionCard
                title="Protection and Networking"
                icon={ShieldCheck}
            >

                <AppKeyValueTable
                    items={[
                        {
                            id: "protection",
                            label: "Termination Protection",
                            value: (
                                <AppStatusBadge
                                    label={
                                        protection == null
                                            ? "Unknown"
                                            : protection
                                                ? "Enabled"
                                                : "Disabled"
                                    }
                                    tone={
                                        protection == null
                                            ? "neutral"
                                            : protection
                                                ? "success"
                                                : "warning"
                                    }
                                />
                            ),
                        },
                        {
                            id: "vpc",
                            label: "Project VPC ID",
                            value: service.projectVpcId ?? "—",
                            copyValue:
                                service.projectVpcId ?? undefined,
                        },
                        {
                            id: "enabled",
                            label: "Local Service Enabled",
                            value: service.enabled
                                ? "Yes"
                                : "No",
                        },
                    ]}
                />

            </AppSectionCard>


            <div className="grid gap-4 xl:grid-cols-2">

                <AppSectionCard
                    title="Maintenance Configuration"
                    icon={CalendarClock}
                >

                    {service.maintenance != null ? (

                        <AppJsonViewer
                            title="Maintenance"
                            data={service.maintenance}
                            copyable={false}
                        />

                    ) : (

                        <p className="text-sm text-muted-foreground">

                            No maintenance configuration available.

                        </p>

                    )}

                </AppSectionCard>


                <AppSectionCard
                    title="Service Tags"
                    icon={Tags}
                >

                    {service.tags != null ? (

                        <AppJsonViewer
                            title="Tags"
                            data={service.tags}
                            copyable={false}
                        />

                    ) : (

                        <p className="text-sm text-muted-foreground">

                            No service tags available.

                        </p>

                    )}

                </AppSectionCard>

            </div>

        </div>
    );
}