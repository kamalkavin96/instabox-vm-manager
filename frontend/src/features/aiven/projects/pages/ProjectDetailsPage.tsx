import { useState } from "react";

import {
    FolderKanban,
    ArrowLeft,
    Pencil,
    Trash2,
    Info,
    Tags,
    Server,
    Mail,
    RefreshCw,
} from "lucide-react";

import {
    Link,
    useParams,
    useNavigate,
    useSearchParams,
} from "react-router-dom";

import { skipToken } from "@reduxjs/toolkit/query";

import AppPageHeader from "@/components/common/AppPageHeader";

import { AppLoadingState } from "@/components/common/AppLoadingState";
import { AppErrorState } from "@/components/common/AppErrorState";
import { AppEmptyState } from "@/components/common/AppEmptyState";
import { AppResourceTabs } from "@/components/common/AppResourceTabs";
import { AppSectionCard } from "@/components/common/AppSectionCard";
import { AppKeyValueTable } from "@/components/common/AppKeyValueTable";
import { AppJsonViewer } from "@/components/common/AppJsonViewer";
import { AppStatusBadge } from "@/components/common/AppStatusBadge";

import { Button } from "@/components/ui/button";

import { useAppSelector } from "@/store/hooks";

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
    selectAivenDisplayTimeZone,
} from "../../store/aiven.selectors";

import {
    formatAivenDateTime,
} from "../../utils/aivenFormat.utils";

import {
    normalizeAivenError,
} from "../../utils/aivenError.utils";

import {
    useGetAivenLocalProjectQuery,
    useGetAivenProjectQuery,
} from "../services/aivenProjectApi";

import {
    ProjectDialog,
} from "../components/ProjectDialog";

import {
    ProjectDeleteDialog,
} from "../components/ProjectDeleteDialog";

import {
    projectDetailsPath,
} from "../components/ProjectTable";

import {
    ProjectServicesTab,
} from "../tabs/ProjectServicesTab";


export default function ProjectDetailsPage() {

    const {
        organizationId,
        projectId,
    } = useParams<{
        organizationId: string;
        projectId: string;
    }>();

    const { credentialId } = useAivenCredential();

    if (!organizationId || !projectId) {

        return (
            <AppErrorState
                title="Invalid Project"
                description="Organization ID and project ID are required."
            />
        );

    }

    return (
        <ProjectDetailsWorkspace
            key={`${credentialId ?? "local"}:${organizationId}:${projectId}`}
            credentialId={credentialId}
            organizationId={organizationId}
            projectId={projectId}
        />
    );
}


function ProjectDetailsWorkspace({
    credentialId,
    organizationId,
    projectId,
}: {
    credentialId: number | null;
    organizationId: string;
    projectId: string;
}) {

    const navigate = useNavigate();

    const [searchParams, setSearchParams] =
        useSearchParams();

    const [editOpen, setEditOpen] =
        useState(false);

    const [deleteOpen, setDeleteOpen] =
        useState(false);

    const timeZone = useAppSelector(
        selectAivenDisplayTimeZone,
    );


    const localQuery = useGetAivenLocalProjectQuery(

        credentialId === null

            ? {
                organizationId,
                projectId,
            }

            : skipToken,

    );


    const liveQuery = useGetAivenProjectQuery(

        credentialId !== null

            ? {
                credentialId,
                organizationId,
                projectId,
            }

            : skipToken,

    );


    const query =
        credentialId === null
            ? localQuery
            : liveQuery;

    const project = query.currentData;


    const requestedTab = searchParams.get("tab");

    const activeTab =
        requestedTab === "configuration" ||
            requestedTab === "emails" ||
            requestedTab === "services"
            ? requestedTab
            : "overview";


    function handleRefresh() {

        if (!query.isUninitialized) {
            void query.refetch();
        }

    }


    function handleTabChange(value: string) {

        setSearchParams(
            (previous) => {

                const next =
                    new URLSearchParams(previous);

                next.set("tab", value);

                return next;

            },
            { replace: true },
        );

    }


    const normalizedError =
        query.isError
            ? normalizeAivenError(query.error)
            : null;


    const canManage =
        credentialId !== null &&
        !query.isError &&
        !query.isFetching &&
        Boolean(project);


    return (
        <div className="space-y-4">

            <AppPageHeader
                title={project?.projectId ?? "Project Details"}
                subtitle="Manage Aiven project"
                icon={<FolderKanban className="size-5" />}
                breadcrumb={
                    <Link
                        to={AIVEN_PATHS.PROJECTS}
                        className="flex items-center gap-2"
                    >
                        <ArrowLeft className="size-3" />

                        Aiven / Projects
                    </Link>
                }
                badge={
                    project && (
                        <AppStatusBadge
                            label={
                                project.enabled
                                    ? "Enabled"
                                    : "Disabled"
                            }
                            tone={
                                project.enabled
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
                            disabled={
                                query.isFetching ||
                                query.isUninitialized
                            }
                            onClick={handleRefresh}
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

                        {project && (

                            <>

                                <Button
                                    variant="outline"
                                    disabled={!canManage}
                                    onClick={() => setEditOpen(true)}
                                >
                                    <Pencil className="size-4" />

                                    Edit
                                </Button>

                                <Button
                                    variant="destructive"
                                    disabled={!canManage}
                                    onClick={() => setDeleteOpen(true)}
                                >
                                    <Trash2 className="size-4" />

                                    Delete
                                </Button>

                            </>

                        )}

                    </>
                }
            />


            {!project && normalizedError && (

                <AppErrorState
                    title={normalizedError.title}
                    description={normalizedError.message}
                    errorCode={normalizedError.status}
                    onRetry={handleRefresh}
                    isRetrying={query.isFetching}
                />

            )}


            {!project &&
                !normalizedError &&
                (query.isLoading || query.isFetching) && (

                    <AppLoadingState
                        title="Loading project..."
                    />

                )}


            {!project &&
                !query.isError &&
                !query.isLoading &&
                !query.isFetching && (

                    <AppEmptyState
                        title="Project not found"
                        description="Synchronize the organization or select a valid credential."
                    />

                )}


            {project && (

                <>

                    {normalizedError && (

                        <div
                            role="alert"
                            className="rounded-md border border-destructive/30 p-3 text-sm text-destructive"
                        >
                            {normalizedError.message}
                        </div>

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

                                    <div className="grid gap-4 xl:grid-cols-2">

                                        <AppSectionCard
                                            title="Project Information"
                                        >

                                            <AppKeyValueTable
                                                items={[

                                                    {
                                                        id: "projectId",
                                                        label: "Project ID",
                                                        value: project.projectId,
                                                        copyValue: project.projectId,
                                                    },

                                                    {
                                                        id: "organization",
                                                        label: "Organization",
                                                        value: (
                                                            <Link
                                                                to={`/aiven/organizations/${encodeURIComponent(project.organizationId)}`}
                                                                className="text-primary hover:underline"
                                                            >
                                                                {project.organizationId}
                                                            </Link>
                                                        ),
                                                    },

                                                    {
                                                        id: "account",
                                                        label: "Account ID",
                                                        value: project.accountId ?? "—",
                                                    },

                                                    {
                                                        id: "parent",
                                                        label: "Parent ID",
                                                        value: project.parentId ?? "—",
                                                    },

                                                    {
                                                        id: "billing",
                                                        label: "Billing Group",
                                                        value: project.billingGroupId ?? "—",
                                                    },

                                                    {
                                                        id: "port",
                                                        label: "Base Port",
                                                        value: project.basePort ?? "—",
                                                    },

                                                    {
                                                        id: "description",
                                                        label: "Description",
                                                        value: project.description ?? "—",
                                                    },

                                                ]}
                                            />

                                        </AppSectionCard>


                                        <AppSectionCard title="Activity">

                                            <AppKeyValueTable
                                                items={[

                                                    {
                                                        id: "details",
                                                        label: "Details Fetched",
                                                        value:
                                                            project.detailsFetched
                                                                ? "Yes"
                                                                : "No",
                                                    },

                                                    {
                                                        id: "detailsSync",
                                                        label: "Details Synced",
                                                        value: formatAivenDateTime(
                                                            project.detailsSyncedAt,
                                                            timeZone,
                                                        ),
                                                    },

                                                    {
                                                        id: "synced",
                                                        label: "Last Synced",
                                                        value: formatAivenDateTime(
                                                            project.syncedAt,
                                                            timeZone,
                                                        ),
                                                    },

                                                    {
                                                        id: "created",
                                                        label: "Local Created",
                                                        value: formatAivenDateTime(
                                                            project.createdAt,
                                                            timeZone,
                                                        ),
                                                    },

                                                    {
                                                        id: "updated",
                                                        label: "Local Updated",
                                                        value: formatAivenDateTime(
                                                            project.updatedAt,
                                                            timeZone,
                                                        ),
                                                    },

                                                ]}
                                            />

                                        </AppSectionCard>

                                    </div>

                                ),
                            },

                            {
                                value: "configuration",
                                label: "Configuration",
                                icon: Tags,
                                content: (

                                    <div className="space-y-4">

                                        <AppJsonViewer
                                            title="Project Tags"
                                            data={project.tags ?? {}}
                                            copyable
                                        />

                                        <AppJsonViewer
                                            title="Project Features"
                                            data={project.features ?? {}}
                                        />

                                        <AppJsonViewer
                                            title="End of Life Extensions"
                                            data={project.endOfLifeExtension ?? {}}
                                        />

                                    </div>

                                ),
                            },

                            {
                                value: "emails",
                                label: "Technical Emails",
                                icon: Mail,
                                content: (

                                    <AppSectionCard title="Technical Contacts">

                                        {project.techEmails?.length ? (

                                            <div className="divide-y">

                                                {project.techEmails.map(
                                                    (item, index) => (

                                                        <div
                                                            key={`${item.email}:${index}`}
                                                            className="py-3 text-sm"
                                                        >
                                                            {item.email}
                                                        </div>

                                                    ),
                                                )}

                                            </div>

                                        ) : (

                                            <AppEmptyState
                                                compact
                                                title="No technical emails"
                                            />

                                        )}

                                    </AppSectionCard>

                                ),
                            },

                            {
                                value: "services",

                                label: "Services",

                                icon: Server,

                                content:
                                    activeTab === "services"
                                        ? (

                                            <ProjectServicesTab
                                                organizationId={organizationId}
                                                projectId={projectId}
                                                credentialId={credentialId}
                                            />

                                        )
                                        : null,
                            },

                        ]}
                    />


                    {credentialId !== null && (

                        <>

                            <ProjectDialog
                                open={editOpen}
                                credentialId={credentialId}
                                organizationId={organizationId}
                                project={project}
                                onClose={() => setEditOpen(false)}
                                onSaved={(updated) => {

                                    if (
                                        updated.projectId !== projectId
                                    ) {

                                        navigate(
                                            projectDetailsPath(
                                                updated.organizationId,
                                                updated.projectId,
                                            ),
                                            { replace: true },
                                        );

                                    }

                                }}
                            />

                            <ProjectDeleteDialog
                                open={deleteOpen}
                                credentialId={credentialId}
                                project={project}
                                onClose={() => setDeleteOpen(false)}
                                onDeleted={() =>
                                    navigate(
                                        AIVEN_PATHS.PROJECTS,
                                        { replace: true },
                                    )
                                }
                            />

                        </>

                    )}

                </>

            )}

        </div>
    );
}