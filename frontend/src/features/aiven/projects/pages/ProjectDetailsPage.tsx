import { useRef, useState } from "react";

import {
    FolderKanban,
    Building2,
    ArrowLeft,
    RefreshCw,
    Trash2,
    LayoutDashboard,
    Server,
    Tags,
    Mail,
    CircleAlert,
    type LucideIcon,
} from "lucide-react";

import {
    Link,
    useNavigate,
    useParams,
} from "react-router-dom";

import { toast } from "sonner";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";

import {
    Tabs,
    TabsList,
    TabsTrigger,
    TabsContent,
} from "@/components/ui/tabs";

import {
    AIVEN_PATHS,
    aivenPaths,
} from "../../constants/aiven.paths";

import {
    useGetAivenProjectQuery,
    useSyncAivenProjectMutation,
} from "../services/aivenProjectApi";

import {
    getProjectErrorMessage,
} from "../utils/project.utils";

import type {
    AivenProjectDetailsTab,
} from "../types/aivenProject.types";

import {
    ProjectOverview,
} from "../components/ProjectOverview";

import {
    ProjectTags,
    ProjectTechnicalContacts,
} from "../components/ProjectMetadata";

import {
    DeleteProjectDialog,
} from "../components/DeleteProjectDialog";

import {
    ServiceResourceTab,
} from "../../services/components/ServiceResourceTab";


// =============================================================
// TAB CONFIGURATION
// =============================================================

const PROJECT_TABS: {
    value: AivenProjectDetailsTab;
    label: string;
    icon: LucideIcon;
}[] = [

        {
            value: "overview",
            label: "Overview",
            icon: LayoutDashboard,
        },

        {
            value: "services",
            label: "Services",
            icon: Server,
        },

        {
            value: "tags",
            label: "Tags",
            icon: Tags,
        },

        {
            value: "contacts",
            label: "Technical Contacts",
            icon: Mail,
        },
    ];


// =============================================================
// LOADING STATE
// =============================================================

function ProjectDetailsLoading() {

    return (
        <div className="space-y-4">

            <div className="
                h-10 animate-pulse rounded-md bg-muted
            " />

            <div className="
                grid grid-cols-1 gap-4
                xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]
            ">

                <div className="
                    h-96 animate-pulse rounded-lg
                    border bg-muted/50
                " />

                <div className="space-y-4">

                    <div className="
                        h-32 animate-pulse rounded-lg
                        border bg-muted/50
                    " />

                    <div className="
                        h-56 animate-pulse rounded-lg
                        border bg-muted/50
                    " />

                </div>

            </div>

        </div>
    );
}


// =============================================================
// SERVICES TAB
// =============================================================


// =============================================================
// PROJECT DETAILS PAGE
// =============================================================

export default function ProjectDetailsPage() {

    const navigate = useNavigate();

    const { projectId } = useParams<{
        projectId: string;
    }>();

    const [activeTab, setActiveTab] =
        useState<AivenProjectDetailsTab>("overview");

    const [deleteDialogOpen, setDeleteDialogOpen] =
        useState(false);

    const syncing = useRef(false);


    // PROJECT DETAILS QUERY

    const {
        currentData: project,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetAivenProjectQuery(
        projectId ?? "",
        {
            skip: !projectId,
        },
    );


    // PROJECT SYNC MUTATION

    const [
        syncProject,
        { isLoading: isSyncing },
    ] = useSyncAivenProjectMutation();

    const busy = isSyncing || deleteDialogOpen;


    // SYNC PROJECT

    async function handleSync() {

        if (!projectId || busy || syncing.current) return;

        syncing.current = true;

        try {

            const result = await syncProject({
                projectId,
            }).unwrap();

            if (result.status === "SUCCESS") {

                toast.success("Project synchronized successfully", {
                    description:
                        `${result.resources.services} services processed.`,
                });

            } else if (result.status === "PARTIAL_SUCCESS") {

                toast.warning("Synchronization partially completed", {
                    description: result.message,
                });

            } else {

                toast.error(
                    result.message || "Project synchronization failed",
                );
            }

        } catch (error) {

            toast.error(getProjectErrorMessage(error));

        } finally {

            syncing.current = false;
        }
    }


    // DELETE SUCCESS

    function handleDeleted() {

        setDeleteDialogOpen(false);

        navigate(AIVEN_PATHS.PROJECTS, {
            replace: true,
        });
    }


    // PAGE RENDER

    return (
        <div className="space-y-4">

            {/* PAGE HEADER */}

            <AppPageHeader
                title={project?.projectId || "Project Details"}
                breadcrumb="Aiven / Projects / Details"
                icon={<FolderKanban className="size-5" />}

                metadata={
                    project ? (

                        <div className="flex flex-wrap items-center gap-3">

                            <Link
                                to={aivenPaths.organizationDetails(
                                    project.organizationId,
                                )}
                                className="
                                    inline-flex items-center gap-1.5
                                    text-xs text-muted-foreground
                                    hover:text-primary hover:underline
                                "
                            >

                                <Building2 className="size-3.5" />

                                {project.organizationName
                                    || project.organizationId}

                            </Link>

                            {isFetching && !isLoading && (

                                <span className="
                                    flex items-center gap-1
                                    text-xs text-muted-foreground
                                ">
                                    <RefreshCw className="size-3 animate-spin" />
                                    Refreshing
                                </span>

                            )}

                        </div>

                    ) : undefined
                }

                actions={

                    <div className="flex flex-wrap items-center gap-2">

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                                navigate(AIVEN_PATHS.PROJECTS)
                            }
                        >
                            <ArrowLeft className="size-4" />
                            Back
                        </Button>


                        {project && (

                            <>

                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="size-8"
                                    title="Refresh project"
                                    aria-label="Refresh project"
                                    disabled={busy || isFetching}
                                    onClick={() => refetch()}
                                >
                                    <RefreshCw className={`
                                        size-3.5
                                        ${isFetching ? "animate-spin" : ""}
                                    `} />
                                </Button>


                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="
                                        text-destructive
                                        hover:bg-destructive/10
                                        hover:text-destructive
                                    "
                                    disabled={busy || isError}
                                    onClick={() =>
                                        setDeleteDialogOpen(true)
                                    }
                                >
                                    <Trash2 className="size-3.5" />
                                    Delete
                                </Button>


                                <Button
                                    size="sm"
                                    disabled={busy || isError}
                                    onClick={handleSync}
                                >

                                    <RefreshCw className={`
                                        size-3.5
                                        ${isSyncing ? "animate-spin" : ""}
                                    `} />

                                    {isSyncing
                                        ? "Synchronizing..."
                                        : "Sync Project"}

                                </Button>

                            </>

                        )}

                    </div>
                }
            />


            {/* MISSING PROJECT ID */}

            {!projectId ? (

                <div className="rounded-lg border p-6">

                    <p className="text-sm text-destructive">
                        Project ID is required.
                    </p>

                </div>

            ) : isLoading || (!project && isFetching) ? (

                <ProjectDetailsLoading />

            ) : isError ? (

                /* ERROR STATE */

                <div className="
                    flex min-h-48 flex-col items-center
                    justify-center gap-3
                    rounded-lg border bg-card p-6
                ">

                    <div className="
                        flex size-10 items-center
                        justify-center rounded-md bg-destructive/10
                    ">
                        <CircleAlert className="size-5 text-destructive" />
                    </div>

                    <div className="space-y-1 text-center">

                        <p className="text-sm font-semibold">
                            Unable to load project
                        </p>

                        <p className="text-xs text-muted-foreground">
                            {getProjectErrorMessage(error)}
                        </p>

                    </div>

                    <Button
                        variant="outline"
                        size="sm"
                        disabled={isFetching}
                        onClick={() => refetch()}
                    >
                        <RefreshCw className={`
                            size-3.5
                            ${isFetching ? "animate-spin" : ""}
                        `} />

                        Retry

                    </Button>

                </div>

            ) : project ? (

                /* PROJECT TABS */

                <Tabs
                    value={activeTab}
                    onValueChange={(value) =>
                        setActiveTab(value as AivenProjectDetailsTab)
                    }
                    className="space-y-4"
                >

                    <div className="overflow-x-auto border-b">

                        <TabsList className="
                            h-auto w-max min-w-full
                            justify-start gap-4
                            rounded-none bg-transparent p-0
                        ">

                            {PROJECT_TABS.map((tab) => {

                                const Icon = tab.icon;

                                return (
                                    <TabsTrigger
                                        key={tab.value}
                                        value={tab.value}
                                        className="
                                            relative flex-none gap-2
                                            rounded-none border-0
                                            border-b-2 border-transparent
                                            bg-transparent px-3 py-2.5
                                            text-sm font-medium
                                            text-muted-foreground
                                            shadow-none
                                            hover:text-foreground
                                            data-[state=active]:border-primary
                                            data-[state=active]:bg-transparent
                                            data-[state=active]:text-primary
                                            data-[state=active]:shadow-none
                                            dark:data-[state=active]:bg-transparent
                                        "
                                    >
                                        <Icon className="size-4" />
                                        {tab.label}
                                    </TabsTrigger>
                                );
                            })}

                        </TabsList>

                    </div>


                    {/* OVERVIEW */}

                    <TabsContent
                        value="overview"
                        className="mt-0"
                    >
                        <ProjectOverview project={project} />
                    </TabsContent>


                    {/* SERVICES */}

                    <TabsContent
                        value="services"
                        className="mt-0"
                    >
                        <ServiceResourceTab
                            key={project.projectId}
                            scope="project"
                            projectId={project.projectId}
                        />
                    </TabsContent>


                    {/* TAGS */}

                    <TabsContent
                        value="tags"
                        className="mt-0"
                    >
                        <ProjectTags tags={project.tags} />
                    </TabsContent>


                    {/* TECHNICAL CONTACTS */}

                    <TabsContent
                        value="contacts"
                        className="mt-0"
                    >
                        <ProjectTechnicalContacts
                            contacts={project.techEmails}
                        />
                    </TabsContent>

                </Tabs>

            ) : (

                <div className="rounded-lg border bg-card p-6">

                    <p className="text-sm text-muted-foreground">
                        Project not found.
                    </p>

                </div>

            )}


            {/* DELETE PROJECT DIALOG */}

            {project && deleteDialogOpen && (

                <DeleteProjectDialog
                    key={project.projectId}
                    open={true}
                    project={project}
                    onClose={() => setDeleteDialogOpen(false)}
                    onDeleted={handleDeleted}
                />

            )}

        </div>
    );
}