import {
    useRef,
    useState,
} from "react";

import {
    FolderKanban,
    Plus,
    RefreshCw,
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
    normalizeAivenError,
    getAivenErrorMessage,
} from "../../utils/aivenError.utils";

import {
    useGetAivenOrganizationsQuery,
    useGetAivenOrganizationsByCredentialQuery,
} from "../../organizations/services/aivenOrganizationApi";

import {
    useGetAivenProjectsQuery,
    useGetAivenLocalOrganizationProjectsQuery,
    useGetAivenProjectQuery,
    useSyncAivenProjectsMutation,
} from "../services/aivenProjectApi";

import {
    ProjectTable,
} from "../components/ProjectTable";

import {
    ProjectDialog,
} from "../components/ProjectDialog";

import {
    ProjectDeleteDialog,
} from "../components/ProjectDeleteDialog";

import type {
    AivenProject,
} from "../types/aivenProject.types";


export default function ProjectsPage() {

    const { credentialId } = useAivenCredential();

    return (
        <ProjectsWorkspace
            key={credentialId ?? "local"}
            credentialId={credentialId}
        />
    );
}


function ProjectsWorkspace({
    credentialId,
}: {
    credentialId: number | null;
}) {

    const [organizationId, setOrganizationId] =
        useState("");

    const [createOpen, setCreateOpen] =
        useState(false);

    const [editingProject, setEditingProject] =
        useState<AivenProject | null>(null);

    const [deletingProject, setDeletingProject] =
        useState<AivenProject | null>(null);

    const syncing = useRef(false);


    const localOrganizations =
        useGetAivenOrganizationsQuery(
            undefined,
            {
                skip: credentialId !== null,
            },
        );

    const liveOrganizations =
        useGetAivenOrganizationsByCredentialQuery(
            credentialId ?? skipToken,
        );

    const organizationQuery =
        credentialId === null
            ? localOrganizations
            : liveOrganizations;

    const organizations =
        organizationQuery.currentData ?? [];


    const selectedOrganizationId =
        organizations.some(
            (item) =>
                item.organizationId === organizationId,
        )
            ? organizationId
            : "";


    const allProjects =
        useGetAivenProjectsQuery(
            undefined,
            {
                skip: Boolean(selectedOrganizationId),
            },
        );

    const organizationProjects =
        useGetAivenLocalOrganizationProjectsQuery(
            selectedOrganizationId || skipToken,
        );

    const query =
        selectedOrganizationId
            ? organizationProjects
            : allProjects;


    const projects = query.currentData ?? [];


    // Fetch full project details before editing.

    const editQuery = useGetAivenProjectQuery(

        credentialId !== null && editingProject

            ? {
                credentialId,
                organizationId:
                    editingProject.organizationId,
                projectId:
                    editingProject.projectId,
            }

            : skipToken,

    );


    const [
        syncProjects,
        { isLoading: isSyncing },
    ] = useSyncAivenProjectsMutation();


    const canManage =
        credentialId !== null &&
        Boolean(selectedOrganizationId) &&
        !organizationQuery.isError;


    async function handleSync() {

        if (
            credentialId === null ||
            !selectedOrganizationId ||
            syncing.current
        ) return;

        syncing.current = true;

        try {

            const result = await syncProjects({
                credentialId,
                organizationId: selectedOrganizationId,
            }).unwrap();

            toast.success(
                `Synchronized ${result.length} projects`,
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

            <AppPageHeader
                title="Projects"
                subtitle="Manage Aiven projects"
                breadcrumb="Aiven / Projects"
                icon={<FolderKanban className="size-5" />}
                metadata={
                    <span>{projects.length} projects</span>
                }
                actions={
                    <>

                        <Button
                            variant="outline"
                            disabled={!canManage || isSyncing}
                            onClick={handleSync}
                        >
                            <RefreshCw
                                className={
                                    isSyncing
                                        ? "size-4 animate-spin"
                                        : "size-4"
                                }
                            />

                            Sync Projects

                        </Button>

                        <Button
                            disabled={!canManage}
                            onClick={() => setCreateOpen(true)}
                        >
                            <Plus className="size-4" />

                            Create Project

                        </Button>

                    </>
                }
            />


            <div className="flex flex-wrap gap-3">

                <AivenCredentialSelector />

                <Select
                    value={
                        selectedOrganizationId || "all"
                    }
                    disabled={
                        organizationQuery.isLoading ||
                        organizationQuery.isError
                    }
                    onValueChange={(value) => {

                        setOrganizationId(
                            value === "all" ? "" : value,
                        );

                        setCreateOpen(false);

                        setEditingProject(null);

                        setDeletingProject(null);

                    }}
                >

                    <SelectTrigger className="w-64">

                        <SelectValue placeholder="Select organization" />

                    </SelectTrigger>

                    <SelectContent>

                        <SelectItem value="all">
                            All Organizations
                        </SelectItem>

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

            </div>


            {organizationQuery.isError && (

                <div
                    role="alert"
                    className="rounded-md border border-destructive/30 p-3 text-sm text-destructive"
                >
                    Unable to load organizations.

                    <Button
                        variant="link"
                        onClick={() =>
                            organizationQuery.refetch()
                        }
                    >
                        Retry
                    </Button>

                </div>

            )}


            <div className="rounded-md border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">

                Showing locally synchronized projects.
                Select a credential and organization to synchronize
                or manage projects.

            </div>


            <ProjectTable
                key={selectedOrganizationId || "all"}
                projects={projects}
                credentialId={
                    canManage ? credentialId : null
                }
                isLoading={query.isLoading}
                isFetching={query.isFetching}
                error={
                    query.isError
                        ? normalizeAivenError(query.error)
                        : null
                }
                onRefresh={handleRefresh}
                onEdit={setEditingProject}
                onDelete={setDeletingProject}
            />


            {credentialId !== null &&
                selectedOrganizationId && (

                    <ProjectDialog
                        open={createOpen}
                        credentialId={credentialId}
                        organizationId={selectedOrganizationId}
                        onClose={() => setCreateOpen(false)}
                    />

                )}


            {editingProject && editQuery.isFetching && (

                <div className="flex items-center gap-3 rounded-md border p-3 text-sm">

                    <RefreshCw className="size-4 animate-spin" />

                    Loading project details...

                    <Button
                        variant="ghost"
                        onClick={() => setEditingProject(null)}
                    >
                        Cancel
                    </Button>

                </div>

            )}


            {editingProject && editQuery.isError && (

                <div
                    role="alert"
                    className="rounded-md border p-3 text-sm text-destructive"
                >

                    {getAivenErrorMessage(editQuery.error)}

                    <Button
                        variant="link"
                        onClick={() => editQuery.refetch()}
                    >
                        Retry
                    </Button>

                    <Button
                        variant="ghost"
                        onClick={() => setEditingProject(null)}
                    >
                        Cancel
                    </Button>

                </div>

            )}


            {credentialId !== null &&
                editingProject &&
                editQuery.currentData &&
                !editQuery.isFetching &&
                !editQuery.isError && (

                    <ProjectDialog
                        open
                        credentialId={credentialId}
                        organizationId={editingProject.organizationId}
                        project={editQuery.currentData}
                        onClose={() => setEditingProject(null)}
                    />

                )}


            {credentialId !== null && deletingProject && (

                <ProjectDeleteDialog
                    open
                    credentialId={credentialId}
                    project={deletingProject}
                    onClose={() => setDeletingProject(null)}
                />

            )}

        </div>
    );
}