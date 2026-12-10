import { useSearchParams } from "react-router-dom";

import {
    LayoutDashboard,
    Cpu,
    Database,
    Users,
    Network,
    Settings2,
    Activity,
    Plug,
    ShieldCheck,
    History,
} from "lucide-react";

import {
    AppResourceTabs,
    type AppResourceTab,
} from "@/components/common/AppResourceTabs";

import { ServiceOverviewTab } from "../tabs/ServiceOverviewTab";
import { ServiceResourcesTab } from "../tabs/ServiceResourcesTab";
import { ServiceConfigurationTab } from "../tabs/ServiceConfigurationTab";
import { ServiceAccessTab } from "../tabs/ServiceAccessTab";
import { ServiceActivityTab } from "../tabs/ServiceActivityTab";

import {
    PostgresDatabasesTab,
    PostgresUsersTab,
    PostgresPoolsTab,
    PostgresConfigurationTab,
    PostgresMonitoringTab,
    PostgresConnectionTab,
    isPostgresService,
} from "../../postgresql";

import type { AivenService } from "../types/aivenService.types";

interface Props {
    service: AivenService;
    credentialId: number | null;
    actionsDisabled?: boolean;
}

const COMMON_TABS = [
    "overview",
    "resources",
    "configuration",
    "access",
    "activity",
] as const;

const POSTGRES_TABS = [
    "overview",
    "resources",
    "databases",
    "users",
    "connection-pools",
    "configuration",
    "monitoring",
    "connection",
    "access",
    "activity",
] as const;

export function ServiceDetailsTabs({
    service,
    credentialId,
    actionsDisabled = false,
}: Props) {

    const [searchParams, setSearchParams] =
        useSearchParams();

    const isPostgres =
        isPostgresService(service.serviceType);

    const allowedTabs: readonly string[] =
        isPostgres ? POSTGRES_TABS : COMMON_TABS;

    const requestedTab =
        searchParams.get("tab") ?? "overview";

    const activeTab =
        allowedTabs.includes(requestedTab)
            ? requestedTab
            : "overview";

    function handleTabChange(value: string) {

        if (!allowedTabs.includes(value)) {
            return;
        }

        setSearchParams(
            (previous) => {

                const next =
                    new URLSearchParams(previous);

                if (value === "overview") {
                    next.delete("tab");
                } else {
                    next.set("tab", value);
                }

                return next;
            },
            { replace: true },
        );
    }

    const postgresProps = {
        service,
        credentialId,
        disabled: actionsDisabled,
    };

    const tabs: AppResourceTab[] = [

        {
            value: "overview",
            label: "Overview",
            icon: LayoutDashboard,
            content:
                activeTab === "overview"
                    ? <ServiceOverviewTab service={service} />
                    : null,
        },

        {
            value: "resources",
            label: "Resources",
            icon: Cpu,
            content:
                activeTab === "resources"
                    ? <ServiceResourcesTab service={service} />
                    : null,
        },

    ];

    if (isPostgres) {

        tabs.push(

            {
                value: "databases",
                label: "Databases",
                icon: Database,
                content:
                    activeTab === "databases"
                        ? <PostgresDatabasesTab {...postgresProps} />
                        : null,
            },

            {
                value: "users",
                label: "Users",
                icon: Users,
                content:
                    activeTab === "users"
                        ? <PostgresUsersTab {...postgresProps} />
                        : null,
            },

            {
                value: "connection-pools",
                label: "Connection Pools",
                icon: Network,
                content:
                    activeTab === "connection-pools"
                        ? <PostgresPoolsTab {...postgresProps} />
                        : null,
            },

            {
                value: "configuration",
                label: "Configuration",
                icon: Settings2,
                content:
                    activeTab === "configuration"
                        ? <PostgresConfigurationTab {...postgresProps} />
                        : null,
            },

            {
                value: "monitoring",
                label: "Monitoring",
                icon: Activity,
                content:
                    activeTab === "monitoring"
                        ? <PostgresMonitoringTab {...postgresProps} />
                        : null,
            },

            {
                value: "connection",
                label: "Connection",
                icon: Plug,
                content:
                    activeTab === "connection"
                        ? <PostgresConnectionTab {...postgresProps} />
                        : null,
            },

        );

    } else {

        tabs.push({
            value: "configuration",
            label: "Configuration",
            icon: Settings2,
            content:
                activeTab === "configuration"
                    ? <ServiceConfigurationTab service={service} />
                    : null,
        });
    }

    tabs.push(

        {
            value: "access",
            label: "Access",
            icon: ShieldCheck,
            content:
                activeTab === "access"
                    ? <ServiceAccessTab serviceId={service.id} />
                    : null,
        },

        {
            value: "activity",
            label: "Activity",
            icon: History,
            content:
                activeTab === "activity"
                    ? <ServiceActivityTab service={service} />
                    : null,
        },

    );

    return (
        <AppResourceTabs
            key={`${service.id}:${credentialId ?? "local"}`}
            tabs={tabs}
            value={activeTab}
            onValueChange={handleTabChange}
        />
    );
}