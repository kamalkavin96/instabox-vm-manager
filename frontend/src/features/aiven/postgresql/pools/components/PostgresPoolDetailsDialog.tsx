import {
    Network,
    RefreshCw,
} from "lucide-react";

import AppModal from "@/components/common/AppModal";

import { Button } from "@/components/ui/button";

import {
    AppKeyValueTable,
} from "@/components/common/AppKeyValueTable";

import {
    AppStatusBadge,
} from "@/components/common/AppStatusBadge";

import {
    AppLoadingState,
} from "@/components/common/AppLoadingState";

import {
    AppErrorState,
} from "@/components/common/AppErrorState";

import { useAppSelector } from "@/store/hooks";

import {
    selectAivenDisplayTimeZone,
} from "../../../store/aiven.selectors";

import {
    formatAivenDateTime,
} from "../../../utils/aivenFormat.utils";

import {
    getAivenErrorMessage,
} from "../../../utils/aivenError.utils";

import {
    useGetAivenPostgresPoolQuery,
} from "../../services/aivenPostgresApi";

import {
    getPostgresPoolModeLabel,
} from "../../utils/aivenPostgres.utils";


interface PostgresPoolDetailsDialogProps {

    serviceId: number;

    poolName: string;

    onClose: () => void;
}


export function PostgresPoolDetailsDialog({
    serviceId,
    poolName,
    onClose,
}: PostgresPoolDetailsDialogProps) {

    const timeZone = useAppSelector(
        selectAivenDisplayTimeZone,
    );


    const query = useGetAivenPostgresPoolQuery(

        {
            serviceId,
            poolName,
        },

        {
            refetchOnMountOrArgChange: true,
        },

    );


    const pool = query.currentData;


    return (
        <AppModal
            open
            onClose={onClose}
            title="Connection Pool Details"
            description={poolName}
            icon={<Network className="size-5" />}
            width={650}
            height={650}
            footer={

                <div className="flex justify-end gap-2">

                    <Button
                        variant="outline"
                        disabled={query.isFetching}
                        onClick={() => void query.refetch()}
                    >

                        <RefreshCw
                            className={
                                query.isFetching
                                    ? "size-4 animate-spin"
                                    : "size-4"
                            }
                        />

                        Refresh

                    </Button>

                    <Button onClick={onClose}>
                        Close
                    </Button>

                </div>

            }
        >

            {query.isError ? (

                <AppErrorState
                    title="Unable to load connection pool"
                    description={
                        getAivenErrorMessage(query.error)
                    }
                    onRetry={() => void query.refetch()}
                    isRetrying={query.isFetching}
                />

            ) : !pool ? (

                <AppLoadingState
                    title="Loading connection pool..."
                />

            ) : (

                <div className="space-y-4">

                    <AppKeyValueTable
                        items={[

                            {
                                id: "id",
                                label: "Local ID",
                                value: pool.id,
                            },

                            {
                                id: "name",
                                label: "Pool Name",
                                value: pool.poolName,
                                copyValue: pool.poolName,
                            },

                            {
                                id: "database",
                                label: "Database",
                                value: pool.databaseName,
                                copyValue: pool.databaseName,
                            },

                            {
                                id: "username",
                                label: "Username",
                                value: pool.username ?? "—",
                            },

                            {
                                id: "mode",
                                label: "Pool Mode",
                                value: getPostgresPoolModeLabel(
                                    pool.poolMode,
                                ),
                            },

                            {
                                id: "size",
                                label: "Configured Pool Size",
                                value: pool.poolSize ?? "—",
                            },

                            {
                                id: "status",
                                label: "Status",
                                value: (

                                    <AppStatusBadge
                                        label={
                                            pool.present
                                                ? "Present"
                                                : "Missing"
                                        }
                                        tone={
                                            pool.present
                                                ? "success"
                                                : "warning"
                                        }
                                    />

                                ),
                            },

                            {
                                id: "service",
                                label: "Service",
                                value: pool.serviceName,
                            },

                            {
                                id: "last-seen",
                                label: "Last Seen",
                                value: formatAivenDateTime(
                                    pool.lastSeenAt,
                                    timeZone,
                                ),
                            },

                            {
                                id: "synced",
                                label: "Last Synchronized",
                                value: formatAivenDateTime(
                                    pool.syncedAt,
                                    timeZone,
                                ),
                            },

                            {
                                id: "created",
                                label: "Record Created",
                                value: formatAivenDateTime(
                                    pool.createdAt,
                                    timeZone,
                                ),
                            },

                            {
                                id: "updated",
                                label: "Record Updated",
                                value: formatAivenDateTime(
                                    pool.updatedAt,
                                    timeZone,
                                ),
                            },

                        ]}
                    />

                    <p className="text-xs text-muted-foreground">

                        Information is retrieved from the local
                        synchronized inventory, not live
                        connection statistics.

                    </p>

                </div>

            )}

        </AppModal>
    );
}