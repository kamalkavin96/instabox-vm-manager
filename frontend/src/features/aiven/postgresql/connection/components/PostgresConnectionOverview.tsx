import {
    Database,
    ShieldCheck,
    Info,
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
} from "../../../store/aiven.selectors";

import {
    formatAivenDateTime,
} from "../../../utils/aivenFormat.utils";

import type {
    AivenPostgresConnection,
} from "../../types/aivenPostgres.types";

interface Props {
    connection: AivenPostgresConnection;
}

export function PostgresConnectionOverview({
    connection,
}: Props) {

    const timeZone = useAppSelector(
        selectAivenDisplayTimeZone,
    );

    return (
        <div className="space-y-4">

            <AppSectionCard
                title="Connection Parameters"
                description="PostgreSQL server connection information."
                icon={Database}
                actions={
                    <AppStatusBadge
                        label="Password Excluded"
                        tone="success"
                    />
                }
            >

                <AppKeyValueTable
                    items={[
                        {
                            id: "host",
                            label: "Hostname",
                            value: connection.host ?? "—",
                            copyValue: connection.host ?? undefined,
                            monospace: true,
                        },
                        {
                            id: "port",
                            label: "Port",
                            value: connection.port ?? "—",
                            copyValue:
                                connection.port !== null
                                    ? String(connection.port)
                                    : undefined,
                            monospace: true,
                        },
                        {
                            id: "database",
                            label: "Database",
                            value: connection.database ?? "—",
                            copyValue:
                                connection.database ?? undefined,
                            monospace: true,
                        },
                        {
                            id: "username",
                            label: "Username",
                            value: connection.username ?? "—",
                            copyValue:
                                connection.username ?? undefined,
                            monospace: true,
                        },
                        {
                            id: "version",
                            label: "PostgreSQL Version",
                            value:
                                connection.serviceVersion ?? "—",
                        },
                        {
                            id: "state",
                            label: "Service State",
                            value: connection.state ?? "—",
                        },
                        {
                            id: "fetched",
                            label: "Last Retrieved",
                            value: formatAivenDateTime(
                                connection.fetchedAt,
                                timeZone,
                            ),
                        },
                    ]}
                />

            </AppSectionCard>

            <AppSectionCard
                title="SSL / TLS Configuration"
                description="Certificate-based server verification."
                icon={ShieldCheck}
            >

                <AppKeyValueTable
                    items={[
                        {
                            id: "provider-ssl",
                            label: "Provider SSL Mode",
                            value:
                                connection.providerSslMode ?? "—",
                        },
                        {
                            id: "ssl",
                            label: "Recommended SSL Mode",
                            value: (
                                <AppStatusBadge
                                    label={
                                        connection.sslMode ?? "Unknown"
                                    }
                                    tone={
                                        connection.sslMode === "verify-full"
                                            ? "success"
                                            : "warning"
                                    }
                                />
                            ),
                            copyValue:
                                connection.sslMode ?? undefined,
                        },
                        {
                            id: "password",
                            label: "Password Included",
                            value: "No",
                        },
                    ]}
                />

                <div className="mt-4 flex items-start gap-2 rounded-md border bg-muted/30 p-3">

                    <Info className="size-4 shrink-0 text-primary" />

                    <p className="text-xs text-muted-foreground">
                        Use the project CA certificate with
                        verify-full SSL mode to verify the
                        PostgreSQL server certificate and hostname.
                    </p>

                </div>

            </AppSectionCard>

        </div>
    );
}