import { FolderKanban } from "lucide-react";
import { Link } from "react-router-dom";

import {
    AppDataTable,
    type AppTableColumn,
} from "@/components/common/AppDataTable";

import {
    AppTableToolbar,
} from "@/components/common/AppTableToolbar";

import { useState } from "react";

import {
    aivenPaths,
} from "../../constants/aiven.paths";

import {
    useGetAivenProjectsByOrganizationQuery,
} from "../../projects/services/aivenProjectApi";

import type {
    AivenProject,
} from "../../projects/types/aivenProject.types";

import {
    formatProjectDate,
    getProjectErrorMessage,
} from "../../projects/utils/project.utils";


const COLUMNS: AppTableColumn<AivenProject>[] = [

    {
        id: "projectId",
        header: "Project Name",

        cell: (project) => (

            <Link
                to={aivenPaths.projectDetails(project.projectId)}
                className="
                    inline-flex items-center gap-2
                    text-sm font-medium text-primary hover:underline
                "
            >
                <FolderKanban className="size-4" />
                {project.projectId}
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
        id: "syncedAt",
        header: "Last Synced",

        cell: (project) => (
            <span className="text-xs">
                {formatProjectDate(project.syncedAt)}
            </span>
        ),
    },
];


export function OrganizationProjectsTab({
    organizationId,
}: {
    organizationId: string;
}) {

    const [search, setSearch] = useState("");

    const {
        currentData,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetAivenProjectsByOrganizationQuery(
        organizationId,
    );

    const projects = currentData ?? [];

    const filteredProjects = projects.filter(
        (project) => project.projectId
            .toLowerCase()
            .includes(search.trim().toLowerCase()),
    );


    return (
        <div className="space-y-3">

            <div className="
                flex items-center gap-2
                rounded-lg border bg-card px-4 py-3
            ">

                <FolderKanban className="size-4 text-primary" />

                <span className="text-sm font-medium">
                    Projects
                </span>

                {!isLoading && !isError && (

                    <span className="
                        rounded-md bg-muted px-2 py-0.5
                        text-xs font-medium
                    ">
                        {projects.length}
                    </span>

                )}

            </div>


            <AppTableToolbar
                search={search}
                onSearchChange={setSearch}
                searchPlaceholder="Search organization projects..."
                onRefresh={() => refetch()}
                isRefreshing={isFetching}
            />


            <AppDataTable
                data={filteredProjects}
                columns={COLUMNS}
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
                        : "Synchronize this organization to import projects."
                }
            />

        </div>
    );
}