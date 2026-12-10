import {
    useMemo,
    useState,
} from "react";

import {
    Eye,
    Pencil,
    Trash2,
    MoreHorizontal,
} from "lucide-react";

import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";

import {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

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

import {
    AppStatusBadge,
} from "@/components/common/AppStatusBadge";

import { useAppSelector } from "@/store/hooks";

import {
    selectAivenDisplayTimeZone,
} from "../../store/aiven.selectors";

import {
    formatAivenDateTime,
} from "../../utils/aivenFormat.utils";

import type {
    AivenProject,
} from "../types/aivenProject.types";

import type {
    AivenNormalizedError,
} from "../../types/aiven.error.types";


interface ProjectTableProps {
    projects: AivenProject[];
    credentialId: number | null;
    isLoading?: boolean;
    isFetching?: boolean;
    error?: AivenNormalizedError | null;
    onRefresh: () => void;
    onEdit?: (project: AivenProject) => void;
    onDelete?: (project: AivenProject) => void;
}


export function projectDetailsPath(
    organizationId: string,
    projectId: string,
) {
    return `/aiven/organizations/${encodeURIComponent(organizationId)}/projects/${encodeURIComponent(projectId)}`;
}


export function ProjectTable({
    projects,
    credentialId,
    isLoading,
    isFetching,
    error,
    onRefresh,
    onEdit,
    onDelete,
}: ProjectTableProps) {

    const [search, setSearch] = useState("");

    const [page, setPage] = useState(1);

    const [pageSize, setPageSize] = useState(10);

    const timeZone = useAppSelector(
        selectAivenDisplayTimeZone,
    );


    const filteredProjects = useMemo(() => {

        const keyword = search.trim().toLowerCase();

        if (!keyword) return projects;

        return projects.filter((project) => [
            project.projectId,
            project.organizationId,
            project.billingGroupId,
            project.description,
        ].some(
            (value) =>
                value?.toLowerCase().includes(keyword),
        ));

    }, [projects, search]);


    const currentPage = Math.min(
        page,
        Math.max(
            1,
            Math.ceil(
                filteredProjects.length / pageSize,
            ),
        ),
    );


    const columns: AppTableColumn<AivenProject>[] = [

        {
            id: "project",
            header: "Project Name",
            cell: (project) => (
                <Link
                    to={projectDetailsPath(
                        project.organizationId,
                        project.projectId,
                    )}
                    className="font-medium text-primary hover:underline"
                >
                    {project.projectId}
                </Link>
            ),
        },

        {
            id: "organization",
            header: "Organization",
            cell: (project) => (
                <Link
                    to={`/aiven/organizations/${encodeURIComponent(project.organizationId)}`}
                    className="text-primary hover:underline"
                >
                    {project.organizationId}
                </Link>
            ),
        },

        {
            id: "billing",
            header: "Billing Group",
            cell: (project) =>
                project.billingGroupId ?? "—",
        },

        {
            id: "port",
            header: "Base Port",
            cell: (project) =>
                project.basePort ?? "—",
        },

        {
            id: "status",
            header: "Status",
            cell: (project) => (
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
            ),
        },

        {
            id: "details",
            header: "Details",
            cell: (project) => (
                <AppStatusBadge
                    label={
                        project.detailsFetched
                            ? "Fetched"
                            : "Partial"
                    }
                    tone={
                        project.detailsFetched
                            ? "success"
                            : "warning"
                    }
                />
            ),
        },

        {
            id: "synced",
            header: "Last Synced",
            cell: (project) =>
                formatAivenDateTime(
                    project.syncedAt,
                    timeZone,
                ),
        },

    ];


    return (
        <div className="space-y-4">

            <AppTableToolbar
                search={search}
                onSearchChange={(value) => {
                    setSearch(value);
                    setPage(1);
                }}
                searchPlaceholder="Search projects..."
                onRefresh={onRefresh}
                isRefreshing={isFetching}
            />


            <AppDataTable
                data={filteredProjects.slice(
                    (currentPage - 1) * pageSize,
                    currentPage * pageSize,
                )}
                columns={columns}
                getRowId={(project) =>
                    JSON.stringify([
                        project.organizationId,
                        project.projectId,
                    ])
                }
                isLoading={isLoading}
                isFetching={isFetching}
                error={error}
                onRetry={onRefresh}
                emptyTitle="No projects found"
                rowActions={(project) => (

                    <DropdownMenu>

                        <DropdownMenuTrigger asChild>

                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Actions for ${project.projectId}`}
                            >
                                <MoreHorizontal className="size-4" />
                            </Button>

                        </DropdownMenuTrigger>


                        <DropdownMenuContent align="end">

                            <DropdownMenuItem asChild>

                                <Link
                                    to={projectDetailsPath(
                                        project.organizationId,
                                        project.projectId,
                                    )}
                                >
                                    <Eye className="size-4" />

                                    View Details
                                </Link>

                            </DropdownMenuItem>


                            {onEdit && (

                                <DropdownMenuItem
                                    disabled={
                                        credentialId === null ||
                                        Boolean(error)
                                    }
                                    onSelect={() =>
                                        onEdit(project)
                                    }
                                >
                                    <Pencil className="size-4" />

                                    Edit Project
                                </DropdownMenuItem>

                            )}


                            {onDelete && (

                                <>

                                    <DropdownMenuSeparator />

                                    <DropdownMenuItem
                                        className="text-destructive"
                                        disabled={
                                            credentialId === null ||
                                            Boolean(error)
                                        }
                                        onSelect={() =>
                                            onDelete(project)
                                        }
                                    >
                                        <Trash2 className="size-4" />

                                        Delete Project
                                    </DropdownMenuItem>

                                </>

                            )}

                        </DropdownMenuContent>

                    </DropdownMenu>

                )}
            />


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

        </div>
    );
}