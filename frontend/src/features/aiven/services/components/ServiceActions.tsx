import { useState } from "react";

import {
    Eye,
    Pencil,
    Settings,
    MoreHorizontal,
    Power,
    PowerOff,
    Trash2,
} from "lucide-react";

import { Link } from "react-router-dom";

import { skipToken } from "@reduxjs/toolkit/query";

import { Button } from "@/components/ui/button";

import {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

import AppModal from "@/components/common/AppModal";

import {
    AppLoadingState,
} from "@/components/common/AppLoadingState";

import {
    AppErrorState,
} from "@/components/common/AppErrorState";

import {
    useGetAivenServiceQuery,
} from "../services/aivenServiceApi";

import {
    getServiceDetailsPath,
    getLiveServiceArgs,
} from "../utils/aivenService.utils";

import {
    normalizeAivenError,
} from "../../utils/aivenError.utils";

import {
    getLifecycleBlockReason,
} from "../hooks/useServiceLifecycle";

import { ServiceDialog } from "./ServiceDialog";

import {
    ServiceLocalSettingsDialog,
} from "./ServiceLocalSettingsDialog";

import {
    ServiceLifecycleDialog,
} from "./ServiceLifecycleDialog";

import type {
    AivenService,
} from "../types/aivenService.types";

import type {
    AivenServiceLifecycleOperation,
} from "../types/aivenServiceLifecycle.types";


interface ServiceActionsProps {

    service: AivenService;

    credentialId: number | null;

    showDetails?: boolean;

    disabled?: boolean;

    onDeleted?: () => void;
}


export function ServiceActions({
    service,
    credentialId,
    showDetails = true,
    disabled = false,
    onDeleted,
}: ServiceActionsProps) {

    const [editOpen, setEditOpen] =
        useState(false);

    const [settingsOpen, setSettingsOpen] =
        useState(false);

    const [lifecycleOperation, setLifecycleOperation] =
        useState<AivenServiceLifecycleOperation | null>(
            null,
        );


    const hasCredential =
        credentialId !== null;


    const providerActionsDisabled =

        disabled ||

        !hasCredential;


    const powerOnBlockReason =
        getLifecycleBlockReason(
            service,
            "power-on",
        );

    const powerOffBlockReason =
        getLifecycleBlockReason(
            service,
            "power-off",
        );

    const deleteBlockReason =
        getLifecycleBlockReason(
            service,
            "delete",
        );


    return (
        <>

            <DropdownMenu>

                <DropdownMenuTrigger asChild>

                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        aria-label={`Actions for ${service.serviceName}`}
                    >

                        <MoreHorizontal className="size-4" />

                    </Button>

                </DropdownMenuTrigger>


                <DropdownMenuContent
                    align="end"
                    className="w-52"
                >

                    {showDetails && (

                        <>

                            <DropdownMenuItem asChild>

                                <Link
                                    to={getServiceDetailsPath(
                                        service.id,
                                    )}
                                >

                                    <Eye className="size-4" />

                                    View Details

                                </Link>

                            </DropdownMenuItem>

                            <DropdownMenuSeparator />

                        </>

                    )}


                    {/* Configuration */}

                    <DropdownMenuItem
                        disabled={providerActionsDisabled}
                        onSelect={() => setEditOpen(true)}
                    >

                        <Pencil className="size-4" />

                        Edit Service

                    </DropdownMenuItem>


                    <DropdownMenuItem
                        disabled={disabled}
                        onSelect={() => setSettingsOpen(true)}
                    >

                        <Settings className="size-4" />

                        Local Settings

                    </DropdownMenuItem>


                    <DropdownMenuSeparator />


                    {/* Power on */}

                    <DropdownMenuItem
                        disabled={
                            providerActionsDisabled ||
                            Boolean(powerOnBlockReason)
                        }
                        title={
                            powerOnBlockReason ??
                            undefined
                        }
                        onSelect={() =>
                            setLifecycleOperation(
                                "power-on",
                            )
                        }
                    >

                        <Power className="size-4 text-emerald-600 dark:text-emerald-400" />

                        Power On

                    </DropdownMenuItem>


                    {/* Power off */}

                    <DropdownMenuItem
                        disabled={
                            providerActionsDisabled ||
                            Boolean(powerOffBlockReason)
                        }
                        title={
                            powerOffBlockReason ??
                            undefined
                        }
                        onSelect={() =>
                            setLifecycleOperation(
                                "power-off",
                            )
                        }
                    >

                        <PowerOff className="size-4 text-amber-600 dark:text-amber-400" />

                        Power Off

                    </DropdownMenuItem>


                    <DropdownMenuSeparator />


                    {/* Delete */}

                    <DropdownMenuItem
                        disabled={
                            providerActionsDisabled ||
                            Boolean(deleteBlockReason)
                        }
                        title={
                            deleteBlockReason ??
                            undefined
                        }
                        className="text-destructive focus:text-destructive"
                        onSelect={() =>
                            setLifecycleOperation(
                                "delete",
                            )
                        }
                    >

                        <Trash2 className="size-4" />

                        Delete Service

                    </DropdownMenuItem>


                    {!hasCredential && (

                        <>

                            <DropdownMenuSeparator />

                            <div className="px-2 py-2 text-xs text-muted-foreground">

                                Select a credential to enable
                                provider operations.

                            </div>

                        </>

                    )}


                    {service.terminationProtection === true && (

                        <>

                            <DropdownMenuSeparator />

                            <div className="px-2 py-2 text-xs text-muted-foreground">

                                Termination protection enabled.

                            </div>

                        </>

                    )}

                </DropdownMenuContent>

            </DropdownMenu>


            {/* Edit dialog */}

            {credentialId !== null && editOpen && (

                <ServiceEditLoader
                    credentialId={credentialId}
                    service={service}
                    onClose={() => setEditOpen(false)}
                />

            )}


            {/* Local settings dialog */}

            <ServiceLocalSettingsDialog
                open={settingsOpen}
                service={service}
                onClose={() => setSettingsOpen(false)}
            />


            {/* Lifecycle dialog */}

            {credentialId !== null &&
                lifecycleOperation !== null && (

                    <ServiceLifecycleDialog
                        open
                        service={service}
                        credentialId={credentialId}
                        operation={lifecycleOperation}
                        onClose={() =>
                            setLifecycleOperation(null)
                        }
                        onCompleted={(operation) => {

                            if (operation === "delete") {

                                onDeleted?.();

                            }

                        }}
                    />

                )}

        </>
    );
}


function ServiceEditLoader({
    credentialId,
    service,
    onClose,
}: {
    credentialId: number;
    service: AivenService;
    onClose: () => void;
}) {

    const query = useGetAivenServiceQuery(

        credentialId > 0

            ? getLiveServiceArgs(
                credentialId,
                service,
            )

            : skipToken,

        {
            refetchOnMountOrArgChange: true,
        },

    );


    const [snapshot, setSnapshot] =
        useState<AivenService | null>(null);


    if (
        !snapshot &&
        query.currentData &&
        query.isSuccess &&
        !query.isFetching &&
        !query.isError
    ) {

        setSnapshot(query.currentData);

    }


    if (snapshot) {

        return (
            <ServiceDialog
                open
                credentialId={credentialId}
                organizationId={service.organizationId}
                projectId={service.projectId}
                service={snapshot}
                onClose={onClose}
            />
        );

    }


    const error = query.isError

        ? normalizeAivenError(query.error)

        : null;


    return (
        <AppModal
            open
            onClose={onClose}
            title="Edit Service"
            description={service.serviceName}
            width={520}
            height={360}
        >

            {error

                ? (

                    <AppErrorState
                        title={error.title}
                        description={error.message}
                        errorCode={error.status}
                        onRetry={() => query.refetch()}
                        isRetrying={query.isFetching}
                    />

                )

                : (

                    <AppLoadingState
                        title="Loading service configuration..."
                    />

                )

            }

        </AppModal>
    );
}