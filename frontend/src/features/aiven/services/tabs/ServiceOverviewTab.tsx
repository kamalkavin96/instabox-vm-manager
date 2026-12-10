import { Server, Globe } from "lucide-react";

import {
    AppSectionCard,
} from "@/components/common/AppSectionCard";

import {
    AppKeyValueTable,
} from "@/components/common/AppKeyValueTable";

import {
    AppStatusBadge,
} from "@/components/common/AppStatusBadge";

import {
    AivenServiceStatusBadge,
} from "../../components/AivenServiceStatusBadge";

import {
    AivenServiceTypeBadge,
} from "../../components/AivenServiceTypeBadge";

import type {
    AivenService,
} from "../types/aivenService.types";


interface ServiceOverviewTabProps {
    service: AivenService;
}


export function ServiceOverviewTab({
    service,
}: ServiceOverviewTabProps) {

    return (
        <div className="grid gap-4 xl:grid-cols-2">

            <AppSectionCard
                title="Service Information"
                icon={Server}
            >

                <AppKeyValueTable
                    items={[
                        {
                            id: "name",
                            label: "Service Name",
                            value: service.serviceName,
                            copyValue: service.serviceName,
                        },
                        {
                            id: "id",
                            label: "Local Service ID",
                            value: service.id,
                            copyValue: String(service.id),
                        },
                        {
                            id: "type",
                            label: "Service Type",
                            value: (
                                <AivenServiceTypeBadge
                                    type={service.serviceType}
                                />
                            ),
                        },
                        {
                            id: "version",
                            label: "Version",
                            value: service.serviceVersion ?? "—",
                        },
                        {
                            id: "state",
                            label: "Service State",
                            value: (
                                <AivenServiceStatusBadge
                                    status={service.state}
                                />
                            ),
                        },
                        {
                            id: "enabled",
                            label: "Local Status",
                            value: (
                                <AppStatusBadge
                                    label={
                                        service.enabled
                                            ? "Enabled"
                                            : "Disabled"
                                    }
                                    tone={
                                        service.enabled
                                            ? "success"
                                            : "neutral"
                                    }
                                />
                            ),
                        },
                        {
                            id: "description",
                            label: "Description",
                            value: service.description || "—",
                        },
                    ]}
                />

            </AppSectionCard>


            <AppSectionCard
                title="Cloud and Project"
                icon={Globe}
            >

                <AppKeyValueTable
                    items={[
                        {
                            id: "organization",
                            label: "Organization ID",
                            value: service.organizationId,
                            copyValue: service.organizationId,
                        },
                        {
                            id: "project",
                            label: "Project",
                            value: service.projectId,
                            copyValue: service.projectId,
                        },
                        {
                            id: "local-project",
                            label: "Local Project ID",
                            value: service.localProjectId,
                        },
                        {
                            id: "plan",
                            label: "Service Plan",
                            value: service.plan ?? "—",
                        },
                        {
                            id: "cloud",
                            label: "Cloud Name",
                            value: service.cloudName ?? "—",
                        },
                        {
                            id: "cloud-description",
                            label: "Cloud Description",
                            value: service.cloudDescription ?? "—",
                        },
                        {
                            id: "vpc",
                            label: "Project VPC ID",
                            value: service.projectVpcId ?? "—",
                            copyValue:
                                service.projectVpcId ?? undefined,
                        },
                    ]}
                />

            </AppSectionCard>

        </div>
    );
}