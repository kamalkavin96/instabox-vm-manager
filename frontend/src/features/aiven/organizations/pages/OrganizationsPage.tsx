import {
    useMemo,
    useRef,
    useState,
} from "react";

import {
    Building2,
    Plus,
    Pencil,
    Eye,
    RefreshCw,
    MoreHorizontal,
} from "lucide-react";

import { Link } from "react-router-dom";

import { skipToken } from "@reduxjs/toolkit/query";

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

import {
    AppStatusBadge,
} from "@/components/common/AppStatusBadge";

import { Button } from "@/components/ui/button";

import {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

import { useAppSelector } from "@/store/hooks";

import {
    AivenCredentialSelector,
} from "../../components/AivenCredentialSelector";

import {
    useAivenCredential,
} from "../../hooks/useAivenCredential";

import {
    aivenPaths,
} from "../../constants/aiven.paths";

import {
    selectAivenDisplayTimeZone,
} from "../../store/aiven.selectors";

import {
    formatAivenDateTime,
    formatAivenStatus,
} from "../../utils/aivenFormat.utils";

import {
    normalizeAivenError,
    getAivenErrorMessage,
} from "../../utils/aivenError.utils";

import {
    useGetAivenOrganizationsQuery,
    useGetAivenOrganizationsByCredentialQuery,
    useSyncAivenOrganizationsMutation,
} from "../services/aivenOrganizationApi";

import {
    OrganizationDialog,
} from "../components/OrganizationDialog";

import type {
    AivenOrganization,
} from "../types/aivenOrganization.types";


const EMPTY_ORGANIZATIONS: AivenOrganization[] = [];


export default function OrganizationsPage() {

    const { credentialId } = useAivenCredential();

    return (
        <OrganizationsWorkspace
            key={credentialId ?? "all"}
            credentialId={credentialId}
        />
    );

}


function OrganizationsWorkspace({
    credentialId,
}: {
    credentialId: number | null;
}) {

    const [search, setSearch] = useState("");

    const [page, setPage] = useState(1);

    const [pageSize, setPageSize] = useState(10);

    const [dialogOpen, setDialogOpen] =
        useState(false);

    const [editingOrganization, setEditingOrganization] =
        useState<AivenOrganization>();

    const syncing = useRef(false);

    const timeZone = useAppSelector(
        selectAivenDisplayTimeZone,
    );


    const localQuery =
        useGetAivenOrganizationsQuery(
            undefined,
            {
                skip: credentialId !== null,
            },
        );

    const liveQuery =
        useGetAivenOrganizationsByCredentialQuery(
            credentialId ?? skipToken,
        );

    const query =
        credentialId === null
            ? localQuery
            : liveQuery;


    const organizations =
        query.currentData ?? EMPTY_ORGANIZATIONS;


    const [
        syncOrganizations,
        { isLoading: isSyncing },
    ] = useSyncAivenOrganizationsMutation();


    const filteredOrganizations = useMemo(() => {

        const keyword = search.trim().toLowerCase();

        if (!keyword) return organizations;

        return organizations.filter(
            (organization) => [

                organization.organizationId,

                organization.organizationName,

                organization.accountId,

                organization.tier,

                organization.description,

            ].some(
                (value) =>
                    value?.toLowerCase().includes(keyword),
            ),
        );

    }, [organizations, search]);


    const currentPage = Math.min(

        page,

        Math.max(
            1,
            Math.ceil(
                filteredOrganizations.length / pageSize,
            ),
        ),

    );


    const visibleOrganizations =
        filteredOrganizations.slice(

            (currentPage - 1) * pageSize,

            currentPage * pageSize,

        );


    async function handleSync() {

        if (
            credentialId === null ||
            syncing.current
        ) return;

        syncing.current = true;

        try {

            const result =
                await syncOrganizations(
                    credentialId,
                ).unwrap();

            toast.success(
                `Synchronized ${result.length} organizations`,
            );

        } catch (error) {

            toast.error(
                getAivenErrorMessage(error),
            );

        } finally {

            syncing.current = false;

        }

    }


    function handleCreate() {

        setEditingOrganization(undefined);

        setDialogOpen(true);

    }


    function handleEdit(
        organization: AivenOrganization,
    ) {

        setEditingOrganization(organization);

        setDialogOpen(true);

    }


    const columns:
        AppTableColumn<AivenOrganization>[] = [

            {
                id: "name",
                header: "Organization Name",
                cell: (organization) => (

                    <Link
                        to={aivenPaths.organizationDetails(
                            organization.organizationId,
                        )}
                        className="font-medium text-primary hover:underline"
                    >
                        {organization.organizationName}
                    </Link>

                ),
            },

            {
                id: "organizationId",
                header: "Organization ID",
                cell: (organization) => (

                    <span className="font-mono text-xs">
                        {organization.organizationId}
                    </span>

                ),
            },

            {
                id: "tier",
                header: "Tier",
                cell: (organization) => (

                    <AppStatusBadge
                        label={
                            formatAivenStatus(
                                organization.tier,
                            )
                        }
                        tone={
                            organization.tier === "business"
                                ? "info"
                                : "neutral"
                        }
                        showIcon={false}
                    />

                ),
            },

            {
                id: "account",
                header: "Account ID",
                cell: (organization) =>

                    organization.accountId ?? "—",

            },

            {
                id: "status",
                header: "Status",
                cell: (organization) => (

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

                ),
            },

            {
                id: "created",
                header: "Created At",
                cell: (organization) =>
                    formatAivenDateTime(
                        organization.organizationCreatedAt,
                        timeZone,
                    ),
            },

            {
                id: "synced",
                header: "Last Synced",
                cell: (organization) =>
                    formatAivenDateTime(
                        organization.syncedAt,
                        timeZone,
                    ),
            },

        ];


    return (
        <div className="space-y-4">

            <AppPageHeader
                title="Organizations"
                subtitle="Manage Aiven organizations"
                breadcrumb="Aiven / Organizations"
                icon={<Building2 className="size-5" />}
                metadata={
                    <span>
                        {organizations.length} organizations
                    </span>
                }
                actions={
                    <>

                        <Button
                            variant="outline"
                            disabled={
                                credentialId === null ||
                                isSyncing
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

                            Sync Organizations

                        </Button>

                        <Button
                            disabled={credentialId === null}
                            onClick={handleCreate}
                        >
                            <Plus className="size-4" />

                            Create Organization

                        </Button>

                    </>
                }
            />


            <AppTableToolbar
                search={search}
                onSearchChange={(value) => {

                    setSearch(value);

                    setPage(1);

                }}
                searchPlaceholder="Search organizations..."
                filters={<AivenCredentialSelector />}
                onRefresh={() => query.refetch()}
                isRefreshing={query.isFetching}
            />


            {credentialId === null && (

                <div className="rounded-md border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">

                    Showing locally synchronized organizations.
                    Select a credential to manage live organizations.

                </div>

            )}


            <AppDataTable
                data={visibleOrganizations}
                columns={columns}
                getRowId={(organization) =>
                    organization.organizationId
                }
                isLoading={query.isLoading}
                isFetching={query.isFetching}
                error={
                    query.isError
                        ? normalizeAivenError(query.error)
                        : null
                }
                onRetry={() => query.refetch()}
                emptyTitle={
                    search.trim()
                        ? "No matching organizations"
                        : "No organizations found"
                }
                rowActions={(organization) => (

                    <DropdownMenu>

                        <DropdownMenuTrigger asChild>

                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Actions for ${organization.organizationName}`}
                            >
                                <MoreHorizontal className="size-4" />
                            </Button>

                        </DropdownMenuTrigger>


                        <DropdownMenuContent align="end">

                            <DropdownMenuItem asChild>

                                <Link
                                    to={aivenPaths.organizationDetails(
                                        organization.organizationId,
                                    )}
                                >
                                    <Eye className="size-4" />

                                    View Details

                                </Link>

                            </DropdownMenuItem>


                            <DropdownMenuItem
                                disabled={credentialId === null}
                                onSelect={() =>
                                    handleEdit(organization)
                                }
                            >
                                <Pencil className="size-4" />

                                Edit Organization

                            </DropdownMenuItem>

                        </DropdownMenuContent>

                    </DropdownMenu>

                )}
            />


            {filteredOrganizations.length > 0 && (

                <AppTablePagination
                    page={currentPage}
                    pageSize={pageSize}
                    totalItems={filteredOrganizations.length}
                    onPageChange={setPage}
                    onPageSizeChange={(size) => {

                        setPageSize(size);

                        setPage(1);

                    }}
                />

            )}


            {credentialId !== null && (

                <OrganizationDialog
                    open={dialogOpen}
                    credentialId={credentialId}
                    organization={editingOrganization}
                    onClose={() => {

                        setDialogOpen(false);

                        setEditingOrganization(undefined);

                    }}
                />

            )}

        </div>
    );

}