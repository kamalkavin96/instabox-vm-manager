import { useMemo, useRef, useState } from "react";

import {
    FolderKanban,
    Building2,
    Tags,
    RefreshCw,
    MoreHorizontal,
    Trash2,
    Copy,
    ExternalLink,
    type LucideIcon,
} from "lucide-react";

import { Link } from "react-router-dom";
import { toast } from "sonner";

import AppPageHeader from "@/components/common/AppPageHeader";

import {
    AppDataTable,
    type AppTableColumn,
} from "@/components/common/AppDataTable";

import {
    AppTableToolbar,
} from "@/components/common/AppTableToolbar";

import {
    AppTablePagination,
} from "@/components/common/AppTablePagination";

import { Button } from "@/components/ui/button";

import {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

import { aivenPaths } from "../../constants/aiven.paths";

import {
    useGetAivenProjectsQuery,
    useSyncAivenProjectMutation,
} from "../services/aivenProjectApi";

import type {
    AivenProject,
} from "../types/aivenProject.types";

import {
    formatProjectDate,
    getProjectErrorMessage,
    hasProjectMetadata,
} from "../utils/project.utils";

import {
    DeleteProjectDialog,
} from "../components/DeleteProjectDialog";


const EMPTY_PROJECTS: AivenProject[] = [];


// =============================================================
// STATISTICS CARD
// =============================================================

function ProjectStatCard({
    title,
    value,
    icon: Icon,
    iconClassName,
    loading,
}: {
    title: string;
    value: number;
    icon: LucideIcon;
    iconClassName: string;
    loading: boolean;
}) {

    return (
        <div className="
            flex items-center gap-3 rounded-lg
            border bg-card px-4 py-3
        ">

            <div className={`
                flex size-10 shrink-0 items-center
                justify-center rounded-md
                ${iconClassName}
            `}>
                <Icon className="size-5" />
            </div>

            <div className="min-w-0 space-y-0.5">

                <p className="text-xs font-medium text-muted-foreground">
                    {title}
                </p>

                {loading ? (
                    <div className="
                        h-7 w-12 animate-pulse rounded bg-muted
                    " />
                ) : (
                    <p className="
                        text-2xl font-semibold leading-7
                        tracking-tight tabular-nums
                    ">
                        {value}
                    </p>
                )}

            </div>

        </div>
    );
}


// =============================================================
// PROJECTS PAGE
// =============================================================

export default function ProjectsPage() {

    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const [syncingProjectId, setSyncingProjectId] =
        useState<string | null>(null);

    const [deletingProject, setDeletingProject] =
        useState<AivenProject | null>(null);

    const syncing = useRef(false);


    // QUERY

    const {
        currentData,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetAivenProjectsQuery();

    const projects = currentData ?? EMPTY_PROJECTS;


    // MUTATION

    const [
        syncProject,
        { isLoading: isSyncing },
    ] = useSyncAivenProjectMutation();

    const busy = isSyncing || deletingProject !== null;


    // STATISTICS

    const statistics = useMemo(() => ({

        total: projects.length,

        organizations: new Set(
            projects
                .map((project) => project.organizationId)
                .filter(Boolean),
        ).size,

        tagged: projects.filter(
            (project) => hasProjectMetadata(project.tags),
        ).length,

    }), [projects]);


    // SEARCH

    const filteredProjects = useMemo(() => {

        const keyword = search.trim().toLowerCase();

        if (!keyword) return projects;

        return projects.filter((project) =>

            [
                project.projectId,
                project.organizationId,
                project.organizationName,
                project.accountId,
                project.billingGroupId,
            ].some((value) =>
                value?.toLowerCase().includes(keyword),
            ),

        );

    }, [projects, search]);


    // PAGINATION

    const pageCount = Math.max(
        1,
        Math.ceil(filteredProjects.length / pageSize),
    );

    const currentPage = Math.min(page, pageCount);

    const visibleProjects = filteredProjects.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize,
    );


    // SYNC PROJECT

    async function handleSync(project: AivenProject) {

        if (busy || syncing.current) return;

        syncing.current = true;
        setSyncingProjectId(project.projectId);

        try {

            const result = await syncProject({
                projectId: project.projectId,
            }).unwrap();

            if (result.status === "SUCCESS") {

                toast.success("Project synchronized", {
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
            setSyncingProjectId(null);
        }
    }


    // COPY PROJECT ID

    async function handleCopy(projectId: string) {

        try {
            await navigator.clipboard.writeText(projectId);
            toast.success("Project ID copied");
        } catch {
            toast.error("Unable to copy project ID");
        }
    }


    // TABLE COLUMNS

    const columns: AppTableColumn<AivenProject>[] = [

        {
            id: "projectId",
            header: "Project Name",

            cell: (project) => (

                <div className="flex items-center gap-2.5">

                    <div className="
                        flex size-8 shrink-0 items-center
                        justify-center rounded-md
                        bg-blue-500/10
                        text-blue-700 dark:text-blue-400
                    ">
                        <FolderKanban className="size-4" />
                    </div>

                    <Link
                        to={aivenPaths.projectDetails(project.projectId)}
                        className="
                            text-sm font-medium
                            text-primary hover:underline
                        "
                    >
                        {project.projectId}
                    </Link>

                </div>
            ),
        },

        {
            id: "organization",
            header: "Organization",

            cell: (project) => (

                <Link
                    to={aivenPaths.organizationDetails(
                        project.organizationId,
                    )}
                    className="
                        inline-flex items-center gap-1.5
                        text-sm text-primary hover:underline
                    "
                >

                    <Building2 className="size-3.5 text-muted-foreground" />

                    {project.organizationName
                        || project.organizationId}

                </Link>
            ),
        },

        {
            id: "basePort",
            header: "Base Port",

            cell: (project) => (
                <span className="font-mono text-xs">
                    {project.basePort ?? "—"}
                </span>
            ),
        },

        {
            id: "billingGroupId",
            header: "Billing Group",

            cell: (project) => (
                <span className="font-mono text-xs">
                    {project.billingGroupId || "—"}
                </span>
            ),
        },

        {
            id: "tags",
            header: "Tags",

            cell: (project) => (

                <span className={`
                    inline-flex rounded px-2 py-0.5
                    text-[11px] font-medium
                    ${hasProjectMetadata(project.tags)
                        ? "bg-violet-500/10 text-violet-700 dark:text-violet-400"
                        : "bg-muted text-muted-foreground"
                    }
                `}>

                    {hasProjectMetadata(project.tags)
                        ? "Configured"
                        : "None"}

                </span>
            ),
        },

        {
            id: "syncedAt",
            header: "Last Synced",

            cell: (project) => (
                <span className="whitespace-nowrap text-xs">
                    {formatProjectDate(project.syncedAt)}
                </span>
            ),
        },

        {
            id: "actions",
            header: "Actions",

            cell: (project) => (

                <div className="flex items-center gap-1">

                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        disabled={busy || isError}
                        title="Sync project"
                        aria-label="Sync project"
                        onClick={() => handleSync(project)}
                    >
                        <RefreshCw className={`
                            size-4 text-muted-foreground
                            ${syncingProjectId === project.projectId
                                ? "animate-spin text-primary"
                                : ""
                            }
                        `} />
                    </Button>

                    <DropdownMenu>

                        <DropdownMenuTrigger asChild>

                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-8"
                                aria-label="Project actions"
                            >
                                <MoreHorizontal className="size-4" />
                            </Button>

                        </DropdownMenuTrigger>

                        <DropdownMenuContent
                            align="end"
                            className="w-48"
                        >

                            <DropdownMenuItem asChild>

                                <Link to={aivenPaths.projectDetails(
                                    project.projectId,
                                )}>
                                    <ExternalLink className="size-4" />
                                    View Details
                                </Link>

                            </DropdownMenuItem>

                            <DropdownMenuItem
                                disabled={busy || isError}
                                onClick={() => handleSync(project)}
                            >
                                <RefreshCw className="size-4" />
                                Sync Project
                            </DropdownMenuItem>

                            <DropdownMenuItem
                                onClick={() =>
                                    handleCopy(project.projectId)
                                }
                            >
                                <Copy className="size-4" />
                                Copy Project ID
                            </DropdownMenuItem>

                            <DropdownMenuSeparator />

                            <DropdownMenuItem
                                disabled={busy || isError}
                                className="
                                    text-destructive
                                    focus:bg-destructive/10
                                    focus:text-destructive
                                "
                                onClick={() => {
                                    if (syncing.current) return;
                                    setDeletingProject(project);
                                }}
                            >
                                <Trash2 className="size-4" />
                                Delete Project
                            </DropdownMenuItem>

                        </DropdownMenuContent>

                    </DropdownMenu>

                </div>
            ),
        },
    ];


    // PAGE RENDER

    return (
        <div className="space-y-4">

            <AppPageHeader
                title="Projects"
                breadcrumb="Aiven / Projects"
                icon={<FolderKanban className="size-5" />}
            />


            {/* STATISTICS */}

            {(!isError || currentData !== undefined) && (

                <div className="
                    grid grid-cols-1 gap-3
                    sm:grid-cols-2 lg:grid-cols-3
                ">

                    <ProjectStatCard
                        title="Total Projects"
                        value={statistics.total}
                        icon={FolderKanban}
                        loading={isLoading}
                        iconClassName="
                            bg-blue-500/10
                            text-blue-700 dark:text-blue-400
                        "
                    />

                    <ProjectStatCard
                        title="Organizations"
                        value={statistics.organizations}
                        icon={Building2}
                        loading={isLoading}
                        iconClassName="
                            bg-green-500/10
                            text-green-700 dark:text-green-400
                        "
                    />

                    <ProjectStatCard
                        title="Tagged Projects"
                        value={statistics.tagged}
                        icon={Tags}
                        loading={isLoading}
                        iconClassName="
                            bg-violet-500/10
                            text-violet-700 dark:text-violet-400
                        "
                    />

                </div>

            )}


            {/* TABLE TOOLBAR */}

            <AppTableToolbar
                search={search}
                onSearchChange={(value) => {
                    setSearch(value);
                    setPage(1);
                }}
                searchPlaceholder="Search projects..."
                onRefresh={() => refetch()}
                isRefreshing={isFetching}
            />


            {/* PROJECTS TABLE */}

            <AppDataTable
                data={visibleProjects}
                columns={columns}
                getRowId={(project) => project.id}
                isLoading={isLoading}
                isFetching={isFetching}
                error={
                    isError
                        ? {
                            title: "Unable to load projects",
                            message: getProjectErrorMessage(error),
                            retryable: true,
                        }
                        : null
                }
                onRetry={() => refetch()}
                emptyTitle={
                    search.trim()
                        ? "No matching projects"
                        : "No projects found"
                }
                emptyDescription={
                    search.trim()
                        ? "Try changing your search."
                        : "Synchronize an account or organization to import projects."
                }
                emptyActions={
                    search.trim() ? (

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                setSearch("");
                                setPage(1);
                            }}
                        >
                            Clear Search
                        </Button>

                    ) : undefined
                }
            />


            {/* PAGINATION */}

            {filteredProjects.length > 0 && (

                <AppTablePagination
                    page={currentPage}
                    pageSize={pageSize}
                    totalItems={filteredProjects.length}
                    onPageChange={setPage}
                    onPageSizeChange={(size) => {
                        setPageSize(size);
                        setPage(1);
                    }}
                />

            )}


            {/* DELETE PROJECT */}

            {deletingProject && (

                <DeleteProjectDialog
                    key={deletingProject.projectId}
                    open={true}
                    project={deletingProject}
                    onClose={() => setDeletingProject(null)}
                />

            )}

        </div>
    );
}