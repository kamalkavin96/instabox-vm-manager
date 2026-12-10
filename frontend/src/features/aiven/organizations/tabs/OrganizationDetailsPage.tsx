import { useState } from "react";

import {
    Building2,
    ArrowLeft,
    Pencil,
    Info,
    FolderKanban,
    ShieldCheck,
    RefreshCw,
} from "lucide-react";

import {
    Link,
    useParams,
    useSearchParams,
} from "react-router-dom";

import { skipToken } from "@reduxjs/toolkit/query";

import AppPageHeader from "@/components/common/AppPageHeader";

import {
    AppLoadingState,
} from "@/components/common/AppLoadingState";

import {
    AppErrorState,
} from "@/components/common/AppErrorState";

import {
    AppEmptyState,
} from "@/components/common/AppEmptyState";

import {
    AppResourceTabs,
} from "@/components/common/AppResourceTabs";

import {
    AppStatusBadge,
} from "@/components/common/AppStatusBadge";

import { Button } from "@/components/ui/button";

import {
    AivenCredentialSelector,
} from "../../components/AivenCredentialSelector";

import {
    useAivenCredential,
} from "../../hooks/useAivenCredential";

import {
    AIVEN_PATHS,
} from "../../constants/aiven.paths";

import {
    normalizeAivenError,
} from "../../utils/aivenError.utils";

import {
    useGetAivenOrganizationsQuery,
    useGetAivenOrganizationQuery,
} from "../services/aivenOrganizationApi";

import {
    OrganizationDialog,
} from "../components/OrganizationDialog";

import {
    OrganizationOverviewTab,
} from "../tabs/OrganizationOverviewTab";

import {
    OrganizationAccessTab,
} from "../tabs/OrganizationAccessTab";

import {
    OrganizationProjectsTab,
} from "../tabs/OrganizationProjectsTab";


export default function OrganizationDetailsPage() {

    const { organizationId } =
        useParams<{ organizationId: string }>();

    const { credentialId } = useAivenCredential();


    if (!organizationId?.trim()) {

        return (
            <AppErrorState
                title="Invalid Organization"
                description="Organization identifier is missing."
            />
        );

    }


    return (
        <OrganizationDetailsWorkspace
            key={`${credentialId ?? "local"}:${organizationId}`}
            organizationId={organizationId}
            credentialId={credentialId}
        />
    );

}


function OrganizationDetailsWorkspace({
    organizationId,
    credentialId,
}: {
    organizationId: string;
    credentialId: number | null;
}) {

    const [
        searchParams,
        setSearchParams,
    ] = useSearchParams();

    const [editOpen, setEditOpen] =
        useState(false);


    const localQuery =
        useGetAivenOrganizationsQuery(
            undefined,
            {
                skip: credentialId !== null,
            },
        );


    const liveQuery =
        useGetAivenOrganizationQuery(

            credentialId === null

                ? skipToken

                : {
                    credentialId,
                    organizationId,
                },

        );


    const query =
        credentialId === null
            ? localQuery
            : liveQuery;


    const organization =

        credentialId === null

            ? localQuery.currentData?.find(
                (item) =>
                    item.organizationId === organizationId,
            )

            : liveQuery.currentData;


    const requestedTab =
        searchParams.get("tab");


    const activeTab =

        requestedTab === "projects" ||
        requestedTab === "access"

            ? requestedTab

            : "overview";


    function handleTabChange(value: string) {

        setSearchParams(
            (previous) => {

                const next =
                    new URLSearchParams(previous);

                next.set("tab", value);

                return next;

            },
            {
                replace: true,
            },
        );

    }


    return (
        <div className="space-y-4">

            <AppPageHeader
                title={
                    organization?.organizationName ??
                    "Organization Details"
                }
                subtitle="Manage Aiven organization"
                icon={<Building2 className="size-5" />}
                breadcrumb={

                    <Link
                        to={AIVEN_PATHS.ORGANIZATIONS}
                        className="flex items-center gap-2"
                    >
                        <ArrowLeft className="size-3" />

                        Aiven / Organizations

                    </Link>

                }
                badge={
                    organization && (

                        <AppStatusBadge
                            label={
                                organization.enabled
                                    ? "Enabled"
                                    : "Disabled"
                            }
                            tone={
                                organization.enabled
                                    ? "success"
                                    : "neutral"
                            }
                        />

                    )
                }
                actions={

                    <>

                        <AivenCredentialSelector />


                        <Button
                            variant="outline"
                            disabled={query.isFetching}
                            onClick={() => query.refetch()}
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


                        {organization && (

                            <Button
                                variant="outline"
                                disabled={credentialId === null}
                                onClick={() =>
                                    setEditOpen(true)
                                }
                            >
                                <Pencil className="size-4" />

                                Edit

                            </Button>

                        )}

                    </>

                }
            />


            {!organization && (

                query.isError

                    ? (
                        <AppErrorState
                            title={
                                normalizeAivenError(
                                    query.error,
                                ).title
                            }
                            description={
                                normalizeAivenError(
                                    query.error,
                                ).message
                            }
                            onRetry={() => query.refetch()}
                        />
                    )

                    : query.isLoading || query.isFetching

                        ? (
                            <AppLoadingState
                                title="Loading organization..."
                            />
                        )

                        : (
                            <AppEmptyState
                                title="Organization not found"
                                description="Select an appropriate credential or synchronize organizations."
                            />
                        )

            )}


            {organization && (

                <>

                    {query.isError && (

                        <p
                            role="alert"
                            className="text-sm text-destructive"
                        >
                            {
                                normalizeAivenError(
                                    query.error,
                                ).message
                            }
                        </p>

                    )}


                    <AppResourceTabs
                        value={activeTab}
                        onValueChange={handleTabChange}
                        tabs={[

                            {
                                value: "overview",
                                label: "Overview",
                                icon: Info,
                                content: (

                                    <OrganizationOverviewTab
                                        organization={organization}
                                    />

                                ),
                            },

                            {
                                value: "projects",
                                label: "Projects",
                                icon: FolderKanban,
                                content:

                                    activeTab === "projects"

                                        ? (
                                            <OrganizationProjectsTab
                                                credentialId={credentialId}
                                                organizationId={organizationId}
                                            />
                                        )

                                        : null,
                            },

                            {
                                value: "access",
                                label: "Access",
                                icon: ShieldCheck,
                                content:

                                    activeTab === "access"

                                        ? (
                                            <OrganizationAccessTab
                                                organizationId={organizationId}
                                            />
                                        )

                                        : null,
                            },

                        ]}
                    />


                    {credentialId !== null && (

                        <OrganizationDialog
                            open={editOpen}
                            credentialId={credentialId}
                            organization={organization}
                            onClose={() =>
                                setEditOpen(false)
                            }
                        />

                    )}

                </>

            )}

        </div>
    );

}