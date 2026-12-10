import {
    useMemo,
    useRef,
    useState,
} from "react";

import {
    Server,
    RefreshCw,
    Activity,
    Power,
    Database,
    Plus,
    type LucideIcon,
} from "lucide-react";

import { skipToken } from "@reduxjs/toolkit/query";

import { toast } from "sonner";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    AivenCredentialSelector,
} from "../../components/AivenCredentialSelector";

import {
    useAivenCredential,
} from "../../hooks/useAivenCredential";

import {
    useGetAivenOrganizationsByCredentialQuery,
    useGetAivenOrganizationProjectsQuery,
} from "../../organizations/services/aivenOrganizationApi";

import {
    useGetAivenServicesQuery,
    useGetAivenCredentialServicesQuery,
    useSyncAivenServicesMutation,
} from "../services/aivenServiceApi";

import {
    normalizeAivenError,
    getAivenErrorMessage,
} from "../../utils/aivenError.utils";

import {
    isServiceRunning,
    isServicePoweredOff,
    normalizeServiceType,
    isSupportedServiceType,
} from "../utils/aivenService.utils";

import { ServiceList } from "../components/ServiceList";

import { ServiceDialog } from "../components/ServiceDialog";

import { ServiceActions } from "../components/ServiceActions";

import type {
    AivenService,
} from "../types/aivenService.types";


const EMPTY_SERVICES: AivenService[] = [];


export default function ServicesPage() {

    return <ServicesWorkspace />;
}


interface ServicesWorkspaceProps {

    title?: string;

    serviceType?: string;

    icon?: LucideIcon;
}


export function ServicesWorkspace({
    title = "All Services",
    serviceType,
    icon = Server,
}: ServicesWorkspaceProps) {

    const { credentialId } = useAivenCredential();

    return (
        <ServicesContent
            key={`${credentialId ?? "local"}:${serviceType ?? "all"}`}
            credentialId={credentialId}
            title={title}
            serviceType={serviceType}
            icon={icon}
        />
    );
}


function ServicesContent({
    credentialId,
    title,
    serviceType,
    icon: Icon,
}: {
    credentialId: number | null;
    title: string;
    serviceType?: string;
    icon: LucideIcon;
}) {

    const [organizationId, setOrganizationId] =
        useState("");

    const [projectId, setProjectId] =
        useState("");

    const [createOpen, setCreateOpen] =
        useState(false);

    const syncing = useRef(false);


    // Local service query

    const localQuery = useGetAivenServicesQuery(

        credentialId === null

            ? serviceType
                ? { serviceType }
                : undefined

            : skipToken,

    );


    // Credential-scoped service query

    const credentialQuery =
        useGetAivenCredentialServicesQuery(
            credentialId ?? skipToken,
        );


    const query =
        credentialId === null
            ? localQuery
            : credentialQuery;


    const allServices =
        query.currentData ?? EMPTY_SERVICES;


    const services = useMemo(() => {

        if (!serviceType) return allServices;

        return allServices.filter(
            (service) =>
                normalizeServiceType(
                    service.serviceType,
                ) === normalizeServiceType(serviceType),
        );

    }, [allServices, serviceType]);


    // Organizations

    const organizationQuery =
        useGetAivenOrganizationsByCredentialQuery(
            credentialId ?? skipToken,
        );

    const organizations =
        organizationQuery.currentData ?? [];


    const selectedOrganizationId =
        organizations.some(
            (organization) =>
                organization.organizationId === organizationId,
        )
            ? organizationId
            : "";


    // Projects

    const projectQuery =
        useGetAivenOrganizationProjectsQuery(

            credentialId !== null &&
            selectedOrganizationId

                ? {
                    credentialId,
                    organizationId:
                        selectedOrganizationId,
                }

                : skipToken,

        );


    const projects =
        projectQuery.currentData ?? [];


    const selectedProjectId =
        projects.some(
            (project) =>
                project.project_id === projectId,
        )
            ? projectId
            : "";


    // Synchronization

    const [
        syncServices,
        { isLoading: isSyncing },
    ] = useSyncAivenServicesMutation();


    const canManageProject =
        credentialId !== null &&
        Boolean(selectedOrganizationId) &&
        Boolean(selectedProjectId) &&
        !organizationQuery.isError &&
        !projectQuery.isError &&
        !organizationQuery.isFetching &&
        !projectQuery.isFetching;


    const normalizedType =
        normalizeServiceType(serviceType);


    const defaultServiceType =
        isSupportedServiceType(normalizedType)
            ? normalizedType
            : undefined;


    // Summary statistics

    const summary = useMemo(() => {

        const running = services.filter(
            isServiceRunning,
        ).length;

        const poweredOff = services.filter(
            isServicePoweredOff,
        ).length;

        return {

            total: services.length,

            running,

            poweredOff,

            other:
                services.length - running - poweredOff,

        };

    }, [services]);


    async function handleSync() {

        if (
            credentialId === null ||
            !canManageProject ||
            syncing.current
        ) return;

        syncing.current = true;

        try {

            const result = await syncServices({

                credentialId,

                organizationId:
                    selectedOrganizationId,

                projectId:
                    selectedProjectId,

            }).unwrap();


            toast.success(
                `Synchronized ${result.length} services`,
            );

        } catch (error) {

            toast.error(
                getAivenErrorMessage(error),
            );

        } finally {

            syncing.current = false;

        }
    }


    function handleRefresh() {

        if (!query.isUninitialized) {

            void query.refetch();

        }
    }


    return (
        <div className="space-y-4">

            {/* Page header */}

            <AppPageHeader
                title={title}
                subtitle="Manage Aiven cloud services"
                breadcrumb={`Aiven / ${title}`}
                icon={<Icon className="size-5" />}
                metadata={
                    <span>{services.length} services</span>
                }
                actions={

                    <>

                        <AivenCredentialSelector />

                        <Button
                            disabled={
                                !canManageProject ||
                                isSyncing
                            }
                            onClick={() => setCreateOpen(true)}
                        >

                            <Plus className="size-4" />

                            Create Service

                        </Button>

                    </>

                }
            />


            {/* Summary */}

            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">

                <SummaryCard
                    label="Total Services"
                    value={summary.total}
                    icon={Server}
                />

                <SummaryCard
                    label="Running"
                    value={summary.running}
                    icon={Activity}
                    iconClassName="text-emerald-600 dark:text-emerald-400"
                />

                <SummaryCard
                    label="Powered Off"
                    value={summary.poweredOff}
                    icon={Power}
                    iconClassName="text-muted-foreground"
                />

                <SummaryCard
                    label="Other States"
                    value={summary.other}
                    icon={Database}
                    iconClassName="text-amber-600 dark:text-amber-400"
                />

            </div>


            {/* Project scope */}

            <div className="space-y-3 rounded-lg border bg-card p-4">

                <div>

                    <h2 className="text-sm font-semibold">
                        Project Management
                    </h2>

                    <p className="mt-1 text-xs text-muted-foreground">

                        Select an organization and project to
                        create or synchronize services.

                    </p>

                </div>


                <div className="flex flex-wrap items-center gap-2">

                    <Select
                        value={selectedOrganizationId}
                        disabled={
                            credentialId === null ||
                            organizationQuery.isFetching ||
                            organizationQuery.isError ||
                            isSyncing ||
                            createOpen
                        }
                        onValueChange={(value) => {

                            setOrganizationId(value);

                            setProjectId("");

                            setCreateOpen(false);

                        }}
                    >

                        <SelectTrigger
                            className="w-full sm:w-64"
                            aria-label="Management organization"
                        >

                            <SelectValue
                                placeholder="Select organization"
                            />

                        </SelectTrigger>


                        <SelectContent>

                            {organizations.map(
                                (organization) => (

                                    <SelectItem
                                        key={organization.organizationId}
                                        value={organization.organizationId}
                                    >
                                        {organization.organizationName}
                                    </SelectItem>

                                ),
                            )}

                        </SelectContent>

                    </Select>


                    <Select
                        value={selectedProjectId}
                        disabled={
                            !selectedOrganizationId ||
                            projectQuery.isFetching ||
                            projectQuery.isError ||
                            isSyncing ||
                            createOpen
                        }
                        onValueChange={setProjectId}
                    >

                        <SelectTrigger
                            className="w-full sm:w-64"
                            aria-label="Management project"
                        >

                            <SelectValue
                                placeholder="Select project"
                            />

                        </SelectTrigger>


                        <SelectContent>

                            {projects.map((project) => (

                                <SelectItem
                                    key={project.project_id}
                                    value={project.project_id}
                                >
                                    {project.project_id}
                                </SelectItem>

                            ))}

                        </SelectContent>

                    </Select>


                    <Button
                        variant="outline"
                        disabled={
                            !canManageProject ||
                            isSyncing ||
                            createOpen
                        }
                        onClick={handleSync}
                    >

                        <RefreshCw
                            className={
                                isSyncing
                                    ? "size-4 animate-spin"
                                    : "size-4"
                            }
                        />

                        {isSyncing
                            ? "Synchronizing..."
                            : "Sync Services"}

                    </Button>

                </div>


                {credentialId === null && (

                    <p className="text-xs text-muted-foreground">

                        Select a credential to create or
                        synchronize services.

                    </p>

                )}


                {organizationQuery.isError && (

                    <div
                        role="alert"
                        className="flex items-center gap-2 text-xs text-destructive"
                    >

                        {getAivenErrorMessage(
                            organizationQuery.error,
                        )}

                        <Button
                            variant="link"
                            size="sm"
                            onClick={() =>
                                organizationQuery.refetch()
                            }
                        >
                            Retry
                        </Button>

                    </div>

                )}


                {projectQuery.isError && (

                    <div
                        role="alert"
                        className="flex items-center gap-2 text-xs text-destructive"
                    >

                        {getAivenErrorMessage(
                            projectQuery.error,
                        )}

                        <Button
                            variant="link"
                            size="sm"
                            onClick={() =>
                                projectQuery.refetch()
                            }
                        >
                            Retry
                        </Button>

                    </div>

                )}

            </div>


            {/* Scope information */}

            <div className="rounded-md border bg-muted/30 px-4 py-3 text-xs text-muted-foreground">

                {credentialId === null

                    ? "Showing all locally synchronized services."

                    : "Showing synchronized services associated with the selected credential."

                }

            </div>


            {/* Service listing */}

            <ServiceList
                services={services}
                fixedServiceType={serviceType}
                isLoading={query.isLoading}
                isFetching={query.isFetching}
                error={
                    query.isError
                        ? normalizeAivenError(query.error)
                        : null
                }
                onRefresh={handleRefresh}
                renderActions={(service) => (

                    <ServiceActions
                        key={JSON.stringify([
                            credentialId,
                            service.id,
                        ])}
                        service={service}
                        credentialId={credentialId}
                        disabled={query.isError}
                    />

                )}
            />


            {/* Create service dialog */}

            {credentialId !== null &&
                selectedOrganizationId &&
                selectedProjectId && (

                    <ServiceDialog
                        open={createOpen}
                        credentialId={credentialId}
                        organizationId={selectedOrganizationId}
                        projectId={selectedProjectId}
                        defaultServiceType={defaultServiceType}
                        onClose={() => setCreateOpen(false)}
                    />

                )}

        </div>
    );
}


function SummaryCard({
    label,
    value,
    icon: Icon,
    iconClassName = "text-primary",
}: {
    label: string;
    value: number;
    icon: LucideIcon;
    iconClassName?: string;
}) {

    return (
        <div className="flex items-center justify-between gap-3 rounded-lg border bg-card p-4">

            <div className="space-y-1">

                <p className="text-xs text-muted-foreground">
                    {label}
                </p>

                <p className="text-2xl font-semibold tabular-nums">
                    {value}
                </p>

            </div>

            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">

                <Icon className={`size-5 ${iconClassName}`} />

            </div>

        </div>
    );
}