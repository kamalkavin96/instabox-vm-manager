import {
    History,
    RefreshCw,
} from "lucide-react";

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
    useAppSelector,
} from "@/store/hooks";

import {
    selectAivenDisplayTimeZone,
} from "../../store/aiven.selectors";

import {
    formatAivenDateTime,
} from "../../utils/aivenFormat.utils";

import type {
    AivenService,
} from "../types/aivenService.types";


interface ServiceActivityTabProps {
    service: AivenService;
}


export function ServiceActivityTab({
    service,
}: ServiceActivityTabProps) {

    const timeZone = useAppSelector(
        selectAivenDisplayTimeZone,
    );


    function formatDate(
        value: string | null | undefined,
    ) {

        return formatAivenDateTime(
            value ?? null,
            timeZone,
        );

    }


    return (
        <div className="grid gap-4 xl:grid-cols-2">

            <AppSectionCard
                title="Service Activity"
                icon={History}
            >

                <AppKeyValueTable
                    items={[
                        {
                            id: "provider-created",
                            label: "Provider Created At",
                            value: formatDate(
                                service.serviceCreatedAt,
                            ),
                        },
                        {
                            id: "provider-updated",
                            label: "Provider Updated At",
                            value: formatDate(
                                service.serviceUpdatedAt,
                            ),
                        },
                        {
                            id: "local-created",
                            label: "Local Record Created",
                            value: formatDate(
                                service.createdAt,
                            ),
                        },
                        {
                            id: "local-updated",
                            label: "Local Record Updated",
                            value: formatDate(
                                service.updatedAt,
                            ),
                        },
                    ]}
                />

            </AppSectionCard>


            <AppSectionCard
                title="Synchronization"
                icon={RefreshCw}
            >

                <AppKeyValueTable
                    items={[
                        {
                            id: "details-fetched",
                            label: "Details Fetched",
                            value: (
                                <AppStatusBadge
                                    label={
                                        service.detailsFetched
                                            ? "Fetched"
                                            : "Not Fetched"
                                    }
                                    tone={
                                        service.detailsFetched
                                            ? "success"
                                            : "warning"
                                    }
                                />
                            ),
                        },
                        {
                            id: "details-synced",
                            label: "Details Synchronized At",
                            value: formatDate(
                                service.detailsSyncedAt,
                            ),
                        },
                        {
                            id: "synced",
                            label: "Last Synchronized At",
                            value: formatDate(
                                service.syncedAt,
                            ),
                        },
                        {
                            id: "timezone",
                            label: "Display Time Zone",
                            value: timeZone,
                        },
                    ]}
                />

            </AppSectionCard>

        </div>
    );
}