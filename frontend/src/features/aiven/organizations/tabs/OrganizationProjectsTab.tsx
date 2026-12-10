import {
    useRef,
    useState,
} from "react";

import {
    FolderKanban,
    Plus,
    RefreshCw,
} from "lucide-react";

import { Link } from "react-router-dom";

import { skipToken } from "@reduxjs/toolkit/query";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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
    AppEmptyState,
} from "@/components/common/AppEmptyState";

import {
    normalizeAivenError,
    getAivenErrorMessage,
} from "../../utils/aivenError.utils";

import {
    useGetAivenOrganizationProjectsQuery,
} from "../services/aivenOrganizationApi";

import {
    useSyncAivenProjectsMutation,
} from "../../projects/services/aivenProjectApi";

import {
    ProjectDialog,
} from "../../projects/components/ProjectDialog";

import {
    projectDetailsPath,
} from "../../projects/components/ProjectTable";

import type {
    AivenOrganizationProject,
} from "../types/aivenOrganization.types";


interface OrganizationProjectsTabProps {
    credentialId: number | null;
    organizationId: string;
}


export function OrganizationProjectsTab({
    credentialId,
    organizationId,
}: OrganizationProjectsTabProps) {

    const [search, setSearch] = useState("");

    const [page, setPage] = useState(1);

    const [pageSize, setPageSize] = useState(10);

    const [billingInput, setBillingInput] =
        useState("");

    const [billingGroupId, setBillingGroupId] =
        useState("");

    const [createOpen, setCreateOpen] =
        useState(false);

    const syncing = useRef(false);


    const query = useGetAivenOrganizationProjectsQuery(

        credentialId === null

            ? skipToken

            : {
                credentialId,
                organizationId,
                billingGroupId:
                    billingGroupId || undefined,
            },

    );


    const [
        syncProjects,
        { isLoading: isSyncing },
    ] = useSyncAivenProjectsMutation();


    if (credentialId === null) {

        return (
            <AppEmptyState
                icon={FolderKanban}
                title="Select a credential"
                description="Select a credential to manage organization projects."
            />
        );

    }


    const projects = query.currentData ?? [];

    const keyword = search.trim().toLowerCase();

    const filteredProjects = projects.filter(
        (project) => [
            project.project_id,
            project.account_id,
            project.billing_group_id,
        ].some(
            (value) =>
                value?.toLowerCase().includes(keyword),
        ),
    );


    const currentPage = Math.min(
        page,
        Math.max(
            1,
            Math.ceil(
                filteredProjects.length / pageSize,
            ),
        ),
    );


    async function handleSync() {

        if (
            credentialId === null ||
            syncing.current
        ) return;

        syncing.current = true;

        try {

            const result = await syncProjects({
                credentialId,
                organizationId,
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


    const columns:
        AppTableColumn<AivenOrganizationProject>[] = [

            {
                id: "project",
                header: "Project Name",
                cell: (project) => (

                    <Link
                        to={projectDetailsPath(
                            organizationId,
                            project.project_id,
                        )}
                        className="font-medium text-primary hover:underline"
                    >
                        {project.project_id}
                    </Link>

                ),
            },

            {
                id: "account",
                header: "Account ID",
                cell: (project) =>
                    project.account_id ?? "—",
            },

            {
                id: "billing",
                header: "Billing Group",
                cell: (project) =>
                    project.billing_group_id ?? "—",
            },

            {
                id: "port",
                header: "Base Port",
                cell: (project) =>
                    project.base_port ?? "—",
            },

            {
                id: "tags",
                header: "Tags",
                cell: (project) =>
                    Object.keys(project.tags ?? {}).length,
            },

        ];


    return (
        <div className="space-y-4">

            <div className="flex flex-wrap items-center justify-between gap-3">

                <div>

                    <h2 className="font-semibold">
                        Organization Projects
                    </h2>

                    <p className="text-sm text-muted-foreground">
                        {projects.length} live projects
                    </p>

                </div>

                <div className="flex gap-2">

                    <Button
                        variant="outline"
                        disabled={isSyncing || query.isError}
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
                        disabled={query.isError}
                        onClick={() => setCreateOpen(true)}
                    >
                        <Plus className="size-4" />

                        Create Project
                    </Button>

                </div>

            </div>


            <AppTableToolbar
                search={search}
                onSearchChange={(value) => {
                    setSearch(value);
                    setPage(1);
                }}
                searchPlaceholder="Search projects..."
                onRefresh={() => query.refetch()}
                isRefreshing={query.isFetching}
                filters={

                    <form
                        className="flex flex-wrap gap-2"
                        onSubmit={(event) => {

                            event.preventDefault();

                            setBillingGroupId(
                                billingInput.trim(),
                            );

                            setPage(1);

                        }}
                    >

                        <Input
                            value={billingInput}
                            placeholder="Billing group ID"
                            aria-label="Billing group ID"
                            className="w-56"
                            onChange={(event) =>
                                setBillingInput(event.target.value)
                            }
                        />

                        <Button
                            type="submit"
                            variant="outline"
                        >
                            Apply
                        </Button>

                        {billingGroupId && (

                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() => {
                                    setBillingInput("");
                                    setBillingGroupId("");
                                    setPage(1);
                                }}
                            >
                                Clear
                            </Button>

                        )}

                    </form>

                }
            />


            <AppDataTable
                data={filteredProjects.slice(
                    (currentPage - 1) * pageSize,
                    currentPage * pageSize,
                )}
                columns={columns}
                getRowId={(project) => project.project_id}
                isLoading={query.isLoading}
                isFetching={query.isFetching}
                error={
                    query.isError
                        ? normalizeAivenError(query.error)
                        : null
                }
                onRetry={() => query.refetch()}
                emptyTitle="No projects found"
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


            <ProjectDialog
                open={createOpen}
                credentialId={credentialId}
                organizationId={organizationId}
                onClose={() => setCreateOpen(false)}
            />

        </div>
    );
}