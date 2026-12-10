import {
    Link,
    useNavigate,
    useParams,
} from "react-router-dom";

import { skipToken } from "@reduxjs/toolkit/query";

import {
    ArrowLeft,
    Server,
    RefreshCw,
    AlertTriangle,
    Cloud,
    Database,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import AppPageHeader from "@/components/common/AppPageHeader";

import {
    AppLoadingState,
} from "@/components/common/AppLoadingState";

import {
    AppErrorState,
} from "@/components/common/AppErrorState";

import {
    AppStatusBadge,
} from "@/components/common/AppStatusBadge";

import {
    AivenCredentialSelector,
} from "../../components/AivenCredentialSelector";

import {
    AivenServiceStatusBadge,
} from "../../components/AivenServiceStatusBadge";

import {
    AivenServiceTypeBadge,
} from "../../components/AivenServiceTypeBadge";

import {
    useAivenCredential,
} from "../../hooks/useAivenCredential";

import {
    parseAivenId,
} from "../../utils/aivenValidation.utils";

import {
    getAivenErrorMessage,
} from "../../utils/aivenError.utils";

import {
    AIVEN_PATHS,
} from "../../constants/aiven.paths";

import {
    useGetAivenLocalServiceQuery,
    useGetAivenServiceQuery,
} from "../services/aivenServiceApi";

import {
    getLiveServiceArgs,
    getServiceTypeLabel,
    getServiceTypePath,
} from "../utils/aivenService.utils";

import {
    ServiceActions,
} from "../components/ServiceActions";

import {
    ServiceDetailsTabs,
} from "../components/ServiceDetailsTabs";

import type {
    AivenService,
} from "../types/aivenService.types";


export default function ServiceDetailsPage() {

    const { serviceId: rawServiceId } =
        useParams<{ serviceId: string }>();

    const serviceId =
        parseAivenId(rawServiceId);

    const { credentialId } =
        useAivenCredential();

    const localQuery =
        useGetAivenLocalServiceQuery(
            serviceId ?? skipToken,
        );

    if (serviceId == null) {

        return (
            <div className="space-y-4">

                <BackButton />

                <AppErrorState
                    title="Invalid Service"
                    description="The requested service identifier is invalid."
                />

            </div>
        );
    }

    const localService =
        localQuery.currentData;

    if (!localService) {

        return (
            <div className="space-y-4">

                <BackButton />

                {localQuery.isError ? (

                    <AppErrorState
                        title="Unable to load service"
                        description={
                            getAivenErrorMessage(
                                localQuery.error,
                            )
                        }
                        onRetry={() => {
                            void localQuery.refetch();
                        }}
                        isRetrying={localQuery.isFetching}
                    />

                ) : (

                    <AppLoadingState
                        title="Loading service..."
                    />

                )}

            </div>
        );
    }

    return (
        <ServiceDetailsContent
            key={`${serviceId}:${credentialId ?? "local"}`}
            localService={localService}
            credentialId={credentialId}
            localFetching={localQuery.isFetching}
            localError={
                localQuery.isError
                    ? localQuery.error
                    : null
            }
            onRefreshLocal={() =>
                localQuery.refetch().unwrap()
            }
        />
    );
}


interface ContentProps {
    localService: AivenService;
    credentialId: number | null;
    localFetching: boolean;
    localError: unknown;
    onRefreshLocal: () => Promise<AivenService>;
}


function ServiceDetailsContent({
    localService,
    credentialId,
    localFetching,
    localError,
    onRefreshLocal,
}: ContentProps) {

    const navigate = useNavigate();

    const liveQuery = useGetAivenServiceQuery(

        credentialId !== null

            ? getLiveServiceArgs(
                credentialId,
                localService,
            )

            : skipToken,

        {
            refetchOnMountOrArgChange: true,
        },
    );

    const liveService =
        liveQuery.currentData;

    const identityMatches =
        liveService !== undefined &&
        liveService.id === localService.id &&
        liveService.organizationId === localService.organizationId &&
        liveService.projectId === localService.projectId &&
        liveService.serviceName === localService.serviceName;

    const hasValidLiveService =
        credentialId !== null &&
        identityMatches &&
        !liveQuery.isError;

    const service =
        hasValidLiveService && liveService
            ? liveService
            : localService;

    const isRefreshing =
        localFetching || liveQuery.isFetching;

    const actionsDisabled =
        Boolean(localError) ||
        isRefreshing ||
        (
            credentialId !== null &&
            !hasValidLiveService
        );

    // Keep child workspaces mounted during ordinary refreshes.
    // Disable provider operations when service validation fails.

    const providerOperationsDisabled =
        Boolean(localError) ||
        (
            credentialId !== null &&
            !hasValidLiveService
        );

    async function handleRefresh() {

        if (isRefreshing) return;

        try {

            await onRefreshLocal();

        } catch {

            // The local query exposes the request error.

        }

        if (
            credentialId !== null &&
            !liveQuery.isUninitialized
        ) {

            try {

                await liveQuery.refetch().unwrap();

            } catch {

                // The live query exposes the request error.

            }
        }
    }

    const serviceTypePath =
        getServiceTypePath(service.serviceType);

    return (
        <div className="min-w-0 space-y-4">

            <AppPageHeader
                title={service.serviceName}
                subtitle={
                    `${getServiceTypeLabel(service.serviceType)} Service`
                }
                description={
                    `${service.organizationId} / ${service.projectId}`
                }
                icon={<Server className="size-5" />}
                breadcrumb={

                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">

                        <Link
                            to={AIVEN_PATHS.SERVICES}
                            className="hover:text-foreground"
                        >
                            Services
                        </Link>

                        <span>/</span>

                        <Link
                            to={serviceTypePath}
                            className="hover:text-foreground"
                        >
                            {getServiceTypeLabel(service.serviceType)}
                        </Link>

                        <span>/</span>

                        <span className="text-foreground">
                            {service.serviceName}
                        </span>

                    </div>

                }
                badge={

                    <AivenServiceStatusBadge
                        status={service.state}
                    />

                }
                metadata={

                    <div className="flex flex-wrap items-center gap-2">

                        <AivenServiceTypeBadge
                            type={service.serviceType}
                        />

                        {hasValidLiveService ? (

                            <AppStatusBadge
                                label="Provider Details"
                                tone="success"
                                icon={Cloud}
                            />

                        ) : (

                            <AppStatusBadge
                                label="Local Snapshot"
                                tone="neutral"
                                icon={Database}
                            />

                        )}

                    </div>

                }
                actions={

                    <div className="flex flex-wrap items-center gap-2">

                        <AivenCredentialSelector />

                        <Button
                            variant="outline"
                            disabled={isRefreshing}
                            onClick={() =>
                                void handleRefresh()
                            }
                        >

                            <RefreshCw
                                className={
                                    isRefreshing
                                        ? "size-4 animate-spin"
                                        : "size-4"
                                }
                            />

                            Refresh

                        </Button>

                        <ServiceActions
                            service={service}
                            credentialId={credentialId}
                            showDetails={false}
                            disabled={actionsDisabled}
                            onDeleted={() =>
                                navigate(
                                    AIVEN_PATHS.SERVICES,
                                    { replace: true },
                                )
                            }
                        />

                    </div>

                }
            />

            {localError != null && (

                <AppErrorState
                    compact
                    title="Local service refresh failed"
                    description={
                        getAivenErrorMessage(localError)
                    }
                    onRetry={() =>
                        void handleRefresh()
                    }
                    isRetrying={isRefreshing}
                />

            )}

            {credentialId === null && (

                <Notice>
                    Select an Aiven credential to enable
                    provider operations. Locally synchronized
                    information remains available.
                </Notice>

            )}

            {credentialId !== null &&
                liveQuery.isFetching &&
                !hasValidLiveService && (

                    <Notice>
                        Retrieving and validating service
                        details from Aiven.
                    </Notice>

                )}

            {credentialId !== null &&
                liveQuery.isError && (

                    <AppErrorState
                        compact
                        title="Provider service details unavailable"
                        description={
                            getAivenErrorMessage(
                                liveQuery.error,
                            )
                        }
                        onRetry={() =>
                            void handleRefresh()
                        }
                        isRetrying={isRefreshing}
                    />

                )}

            {credentialId !== null &&
                liveService &&
                !identityMatches && (

                    <Notice>
                        The provider response does not match
                        the selected service. Provider operations
                        are disabled.
                    </Notice>

                )}

            <ServiceDetailsTabs
                service={service}
                credentialId={credentialId}
                actionsDisabled={providerOperationsDisabled}
            />

        </div>
    );
}


function BackButton() {

    return (
        <Button variant="outline" asChild>

            <Link to={AIVEN_PATHS.SERVICES}>

                <ArrowLeft className="size-4" />

                Back to Services

            </Link>

        </Button>
    );
}


function Notice({
    children,
}: {
    children: React.ReactNode;
}) {

    return (
        <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 p-3">

            <AlertTriangle className="size-4 shrink-0 text-amber-600" />

            <p className="text-xs text-muted-foreground">
                {children}
            </p>

        </div>
    );
}