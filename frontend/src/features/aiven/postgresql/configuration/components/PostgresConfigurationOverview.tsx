import { Settings2 } from "lucide-react";

import {
    AppSectionCard,
} from "@/components/common/AppSectionCard";

import {
    AppKeyValueTable,
} from "@/components/common/AppKeyValueTable";

import { useAppSelector } from "@/store/hooks";

import {
    selectAivenDisplayTimeZone,
} from "../../../store/aiven.selectors";

import {
    formatAivenDateTime,
} from "../../../utils/aivenFormat.utils";

import type {
    PostgresConfiguration,
} from "../postgresConfiguration.utils";


interface Props {

    configuration: PostgresConfiguration;

}


export function PostgresConfigurationOverview({
    configuration,
}: Props) {

    const timeZone = useAppSelector(
        selectAivenDisplayTimeZone,
    );


    return (
        <AppSectionCard
            title="Configuration Overview"
            description="PostgreSQL version and configuration inventory."
            icon={Settings2}
        >

            <AppKeyValueTable
                items={[

                    {
                        id: "service",
                        label: "Service",
                        value: configuration.serviceName,
                    },

                    {
                        id: "version",
                        label: "Current PostgreSQL Version",
                        value: configuration.serviceVersion ?? "—",
                    },

                    {
                        id: "default",
                        label: "Default Version",
                        value: configuration.defaultVersion ?? "—",
                    },

                    {
                        id: "latest",
                        label: "Latest Available Version",
                        value:
                            configuration.latestAvailableVersion ?? "—",
                    },

                    {
                        id: "config-sync",
                        label: "Configuration Synchronized",
                        value: formatAivenDateTime(
                            configuration.configSyncedAt,
                            timeZone,
                        ),
                    },

                    {
                        id: "schema-sync",
                        label: "Schema Synchronized",
                        value: formatAivenDateTime(
                            configuration.schemaSyncedAt,
                            timeZone,
                        ),
                    },

                    {
                        id: "revision",
                        label: "Local Record Version",
                        value: configuration.version,
                    },

                ]}
            />

        </AppSectionCard>
    );
}