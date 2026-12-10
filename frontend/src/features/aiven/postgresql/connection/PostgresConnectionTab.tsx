import {
    Plug,
    RefreshCw,
    KeyRound,
    Code2,
    Eraser,
    Loader2,
    AlertTriangle,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    AppEmptyState,
} from "@/components/common/AppEmptyState";

import {
    AppErrorState,
} from "@/components/common/AppErrorState";

import {
    AppLoadingState,
} from "@/components/common/AppLoadingState";

import {
    AppStatusBadge,
} from "@/components/common/AppStatusBadge";

import {
    isPostgresService,
} from "../utils/aivenPostgres.utils";

import {
    usePostgresConnection,
} from "./hooks/usePostgresConnection";

import {
    PostgresConnectionOverview,
} from "./components/PostgresConnectionOverview";

import {
    PostgresConnectionConfigurations,
} from "./components/PostgresConnectionConfigurations";

import {
    PostgresConnectionCertificate,
} from "./components/PostgresConnectionCertificate";

import {
    PostgresConnectionCodeBlock,
} from "./components/PostgresConnectionCodeBlock";

import type {
    AivenService,
} from "../../services/types/aivenService.types";

interface Props {
    service: AivenService;
    credentialId: number | null;
    disabled?: boolean;
}

export function PostgresConnectionTab(
    props: Props,
) {

    if (!isPostgresService(props.service.serviceType)) {

        return (
            <AppEmptyState
                icon={Plug}
                title="Unsupported Service"
                description="Connection management is available only for PostgreSQL."
            />
        );
    }

    return (
        <ConnectionWorkspace
            key={[
                props.service.id,
                props.credentialId ?? "local",
                props.disabled ? "disabled" : "enabled",
            ].join(":")}
            {...props}
        />
    );
}

function ConnectionWorkspace({
    service,
    credentialId,
    disabled = false,
}: Props) {

    const manager = usePostgresConnection({
        serviceId: service.id,
        serviceName: service.serviceName,
        credentialId,
        disabled,
    });

    if (credentialId === null) {

        return (
            <AppEmptyState
                bordered
                icon={KeyRound}
                title="Credential Required"
                description="Select an Aiven credential to retrieve PostgreSQL connection information."
            />
        );
    }

    if (disabled) {

        return (
            <AppEmptyState
                bordered
                icon={Plug}
                title="Connection Information Unavailable"
                description="Connection information is currently unavailable for this service."
            />
        );
    }

    return (
        <div className="space-y-4">

            {/* Header */}

            <div className="flex flex-wrap items-center justify-between gap-3">

                <div className="space-y-1">

                    <h2 className="text-base font-semibold">
                        PostgreSQL Connection
                    </h2>

                    <p className="text-xs text-muted-foreground">
                        Connection parameters and application
                        configurations for {service.serviceName}.
                    </p>

                </div>

                <div className="flex flex-wrap items-center gap-2">

                    {manager.connection && (

                        <AppStatusBadge
                            label="Details Loaded"
                            tone="success"
                        />

                    )}

                    <Button
                        variant="outline"
                        disabled={
                            !manager.connection &&
                            !manager.configurations &&
                            !manager.isBusy &&
                            !manager.error
                        }
                        onClick={manager.clear}
                    >

                        <Eraser className="size-4" />

                        Clear

                    </Button>

                    <Button
                        disabled={
                            !manager.canFetch ||
                            manager.isBusy
                        }
                        onClick={() =>
                            void manager.loadConnection()
                        }
                    >

                        {manager.operation === "details" ? (

                            <Loader2 className="size-4 animate-spin" />

                        ) : (

                            <RefreshCw className="size-4" />

                        )}

                        {manager.connection
                            ? "Refresh Details"
                            : "Load Connection"}

                    </Button>

                </div>

            </div>

            {/* Security notice */}

            <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 p-3">

                <AlertTriangle className="size-4 shrink-0 text-amber-600" />

                <p className="text-xs text-muted-foreground">

                    Connection information is retrieved on demand
                    and kept outside Redux. Passwords are excluded.
                    Information is cleared when this workspace
                    unmounts or the selected credential changes.

                </p>

            </div>

            {/* Error */}

            {manager.error && (

                <AppErrorState
                    compact
                    title="Connection request failed"
                    description={manager.error}
                />

            )}

            {/* Loading */}

            {manager.operation === "details" &&
                !manager.connection && (

                    <AppLoadingState
                        title="Loading connection information..."
                    />

                )}

            {/* Empty state */}

            {!manager.connection &&
                !manager.isBusy &&
                !manager.error && (

                    <AppEmptyState
                        bordered
                        icon={Plug}
                        title="Connection information not loaded"
                        description="Load connection details from Aiven when required."
                        actions={

                            <Button
                                onClick={() =>
                                    void manager.loadConnection()
                                }
                            >
                                Load Connection
                            </Button>

                        }
                    />

                )}

            {/* Connection overview */}

            {manager.connection && (

                <>

                    <PostgresConnectionOverview
                        connection={manager.connection}
                    />

                    <PostgresConnectionCodeBlock
                        title="JDBC URL"
                        description="Java PostgreSQL datasource URL without a password."
                        language="jdbc"
                        code={manager.connection.jdbcUrl}
                    />

                    <PostgresConnectionCodeBlock
                        title="Connection URI"
                        description="PostgreSQL connection URI without a password."
                        language="uri"
                        code={manager.connection.connectionUri}
                    />

                </>

            )}

            {/* Certificate */}

            <PostgresConnectionCertificate
                disabled={
                    !manager.canFetch ||
                    manager.isBusy
                }
                downloading={
                    manager.operation === "certificate"
                }
                onDownload={() =>
                    void manager.downloadCertificate()
                }
            />

            {/* Application configurations */}

            <div className="space-y-4">

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4">

                    <div className="space-y-1">

                        <h3 className="text-sm font-semibold">
                            Application Configurations
                        </h3>

                        <p className="text-xs text-muted-foreground">
                            Generate ready-to-configure connection examples.
                        </p>

                    </div>

                    <Button
                        variant="outline"
                        disabled={
                            !manager.canFetch ||
                            manager.isBusy
                        }
                        onClick={() =>
                            void manager.loadConfigurations()
                        }
                    >

                        {manager.operation === "configurations" ? (

                            <Loader2 className="size-4 animate-spin" />

                        ) : (

                            <Code2 className="size-4" />

                        )}

                        {manager.configurations
                            ? "Regenerate"
                            : "Generate Configurations"}

                    </Button>

                </div>

                {manager.operation === "configurations" &&
                    !manager.configurations && (

                        <AppLoadingState
                            compact
                            title="Generating configurations..."
                        />

                    )}

                {manager.configurations && (

                    <PostgresConnectionConfigurations
                        configurations={manager.configurations}
                    />

                )}

            </div>

        </div>
    );
}