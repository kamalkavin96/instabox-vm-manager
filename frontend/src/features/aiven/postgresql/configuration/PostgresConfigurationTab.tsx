import {

    useMemo,

    useState,

} from "react";

import {

    Settings2,

    RefreshCw,

    ListChecks,

    CheckCircle2,

    Save,

    AlertTriangle,

} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    AppEmptyState,
} from "@/components/common/AppEmptyState";

import {
    AppLoadingState,
} from "@/components/common/AppLoadingState";

import {
    AppErrorState,
} from "@/components/common/AppErrorState";

import {
    isPostgresService,
} from "../utils/aivenPostgres.utils";

import {
    usePostgresConfiguration,
} from "./hooks/usePostgresConfiguration";

import {
    PostgresConfigurationOverview,
} from "./components/PostgresConfigurationOverview";

import {
    PostgresConfigurationEditor,
} from "./components/PostgresConfigurationEditor";

import {
    PostgresConfigurationSchema,
} from "./components/PostgresConfigurationSchema";

import {
    PostgresConfigurationUpdateDialog,
} from "./components/PostgresConfigurationUpdateDialog";

import {

    getPostgresSettingSchemas,

    getPostgresSettingValues,

    validatePostgresSettings,

    type PostgresConfiguration,

    type PostgresSettingValues,

    type PostgresSettingChanges,

} from "./postgresConfiguration.utils";

import type {
    AivenService,
} from "../../services/types/aivenService.types";


interface Props {

    service: AivenService;

    credentialId: number | null;

    disabled?: boolean;

}


export function PostgresConfigurationTab(
    props: Props,
) {

    if (!isPostgresService(props.service.serviceType)) {

        return (
            <AppEmptyState
                icon={Settings2}
                title="Unsupported Service"
                description="Configuration management is available only for PostgreSQL."
            />
        );

    }


    return (
        <ConfigurationWorkspace
            key={`${props.service.id}:${props.credentialId ?? "local"}`}
            {...props}
        />
    );
}


function ConfigurationWorkspace({

    service,

    credentialId,

    disabled = false,

}: Props) {

    const manager = usePostgresConfiguration({

        serviceId: service.id,

        serviceName: service.serviceName,

        credentialId,

        disabled,

    });


    const configuration =
        manager.configuration;


    return (
        <div className="space-y-4">

            <div className="flex flex-wrap items-center justify-between gap-3">

                <div className="space-y-1">

                    <h2 className="text-base font-semibold">
                        PostgreSQL Configuration
                    </h2>

                    <p className="text-xs text-muted-foreground">
                        Manage settings for {service.serviceName}.
                    </p>

                </div>


                <div className="flex flex-wrap gap-2">

                    <Button
                        variant="outline"
                        disabled={manager.isBusy}
                        onClick={() => void manager.refresh()}
                    >

                        <RefreshCw
                            className={
                                manager.operation === "loading"
                                    ? "size-4 animate-spin"
                                    : "size-4"
                            }
                        />

                        Refresh

                    </Button>


                    <Button
                        variant="outline"
                        disabled={
                            !manager.canManage ||
                            manager.isBusy
                        }
                        onClick={() =>
                            void manager.synchronize(true)
                        }
                    >

                        <ListChecks className="size-4" />

                        Sync Schema

                    </Button>


                    <Button
                        disabled={
                            !manager.canManage ||
                            manager.isBusy
                        }
                        onClick={() =>
                            void manager.synchronize()
                        }
                    >

                        <RefreshCw
                            className={
                                manager.operation === "syncing"
                                    ? "size-4 animate-spin"
                                    : "size-4"
                            }
                        />

                        Sync Configuration

                    </Button>

                </div>

            </div>


            {credentialId === null && (

                <div className="flex items-start gap-2 rounded-md border border-amber-500/30 p-3">

                    <AlertTriangle className="size-4 shrink-0 text-amber-600" />

                    <p className="text-xs text-muted-foreground">

                        Select a credential to synchronize,
                        validate or update PostgreSQL configuration.

                    </p>

                </div>

            )}


            {manager.error && (

                <AppErrorState
                    compact
                    title="Configuration request failed"
                    description={manager.error}
                    onRetry={() =>
                        void manager.refresh()
                    }
                    isRetrying={manager.isBusy}
                />

            )}


            {!configuration && manager.isBusy && (

                <AppLoadingState
                    title="Loading configuration..."
                />

            )}


            {!configuration &&
                !manager.isBusy &&
                manager.notSynchronized && (

                    <AppEmptyState
                        bordered
                        icon={Settings2}
                        title="Configuration not synchronized"
                        description="Synchronize the PostgreSQL configuration from Aiven."
                        actions={

                            <Button
                                disabled={!manager.canManage}
                                onClick={() =>
                                    void manager.synchronize()
                                }
                            >
                                Sync Configuration
                            </Button>

                        }
                    />

                )}


            {configuration && (

                <ConfigurationContent
                    key={[
                        configuration.id,
                        configuration.version,
                        configuration.configSyncedAt,
                        configuration.schemaSyncedAt,
                    ].join(":")}
                    configuration={configuration}
                    manager={manager}
                    serviceName={service.serviceName}
                />

            )}

        </div>
    );
}


function ConfigurationContent({

    configuration,

    manager,

    serviceName,

}: {

    configuration: PostgresConfiguration;

    manager: ReturnType<typeof usePostgresConfiguration>;

    serviceName: string;

}) {

    const original = useMemo(

        () => getPostgresSettingValues(
            configuration.userConfig,
        ),

        [configuration.userConfig],

    );


    const schemas = useMemo(

        () => getPostgresSettingSchemas(
            configuration.configSchema,
        ),

        [configuration.configSchema],

    );


    const [values, setValues] =
        useState<PostgresSettingValues>(original);

    const [validatedPayload, setValidatedPayload] =
        useState<string | null>(null);

    const [pendingChanges, setPendingChanges] =
        useState<PostgresSettingChanges | null>(null);


    const validation = validatePostgresSettings(

        values,

        original,

        schemas,

    );


    const payload =
        JSON.stringify(validation.changes);


    const validated =
        validatedPayload === payload;


    const canEdit =

        manager.canManage &&

        !manager.isBusy &&

        !manager.error &&

        configuration.configSyncedAt !== null;


    const canValidate =

        canEdit &&

        validation.valid &&

        validation.hasChanges;


    async function handleValidate() {

        if (!canValidate) return;


        setValidatedPayload(null);


        const success =
            await manager.validate(
                validation.changes,
            );


        if (success) {

            setValidatedPayload(payload);

            toast.success(
                "Backend configuration validation passed",
            );

        }
    }


    return (
        <div className="space-y-4">

            <PostgresConfigurationOverview
                configuration={configuration}
            />


            <PostgresConfigurationEditor
                schemas={schemas}
                values={values}
                original={original}
                errors={validation.errors}
                disabled={!canEdit}
                onChange={(name, value) => {

                    setValues((previous) => ({

                        ...previous,

                        [name]: value,

                    }));

                    setValidatedPayload(null);

                }}
                onReset={() => {

                    setValues(original);

                    setValidatedPayload(null);

                }}
            />


            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4">

                <div className="space-y-1">

                    <p className="text-sm font-medium">

                        {Object.keys(validation.changes).length}
                        {" "}pending configuration changes

                    </p>


                    {validated && (

                        <p className="flex items-center gap-1 text-xs text-emerald-600">

                            <CheckCircle2 className="size-4" />

                            Backend validation passed

                        </p>

                    )}

                </div>


                <div className="flex gap-2">

                    <Button
                        variant="outline"
                        disabled={!canValidate}
                        onClick={handleValidate}
                    >

                        <ListChecks className="size-4" />

                        Validate

                    </Button>


                    <Button
                        disabled={
                            !canValidate ||
                            !validated
                        }
                        onClick={() =>
                            setPendingChanges({
                                ...validation.changes,
                            })
                        }
                    >

                        <Save className="size-4" />

                        Apply Changes

                    </Button>

                </div>

            </div>


            <PostgresConfigurationSchema
                schemas={schemas}
            />


            {pendingChanges !== null && (

                <PostgresConfigurationUpdateDialog
                    serviceName={serviceName}
                    changes={pendingChanges}
                    original={original}
                    busy={manager.isBusy}
                    onClose={() =>
                        setPendingChanges(null)
                    }
                    onConfirm={async (confirmation) => {

                        const success =
                            await manager.update(

                                pendingChanges,

                                confirmation,

                            );


                        if (success) {

                            setValidatedPayload(null);

                            setValues(original);

                        }


                        return success;

                    }}
                />

            )}

        </div>
    );
}