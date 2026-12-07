import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    ArrowUpRight,
    Pencil,
    Trash2,
    FolderKanban,
    Building2,
    Loader2,
    ShieldCheck,
    ShieldAlert,
} from "lucide-react";

import { useDispatch } from "react-redux";
import { toast } from "sonner";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import {
    Card,
    CardContent,
    CardHeader,
    CardFooter,
} from "@/components/ui/card";

import {
    gcpOrganizationApi,
    useGetGcpAccountQuery,
    useGetGcpOrganizationsByAccountQuery,
    useDeleteGcpAccountMutation,
} from "../api/gcpOrganizationApi";

import GcpAccountFormModal from "../components/GcpAccountFormModal";
import GcpOrganizationCard from "../components/GcpOrganizationCard";
import SyncGcpOrganizationsButton from "../components/SyncGcpOrganizationsButton";

import {
    useGetGcpProjectsByAccountQuery,
    SyncGcpProjectsButton,
} from "../../projects";
import AppResourceCard from "@/components/common/AppResourceCard";

export default function GcpAccountDetailsPage() {

    const { accountId } = useParams<{
        accountId: string;
    }>();

    const id = Number(accountId);

    const validId =
        Number.isSafeInteger(id) && id > 0;

    const navigate = useNavigate();
    const dispatch = useDispatch();

    const [editOpen, setEditOpen] = useState(false);

    // ==========================================
    // ACCOUNT QUERY
    // ==========================================

    const {
        currentData: account,
        isLoading,
        isFetching,
        isError,
    } = useGetGcpAccountQuery(id, {
        skip: !validId,
    });

    // ==========================================
    // PROJECTS QUERY
    // ==========================================

    const {
        currentData: projects = [],
        isLoading: projectsLoading,
        isFetching: projectsFetching,
        isError: projectsError,
    } = useGetGcpProjectsByAccountQuery(id, {
        skip: !validId || !account,
    });

    // ==========================================
    // ORGANIZATIONS QUERY
    // ==========================================

    const {
        currentData: organizations = [],
        isLoading: organizationsLoading,
        isFetching: organizationsFetching,
        isError: organizationsError,
    } = useGetGcpOrganizationsByAccountQuery(id, {
        skip: !validId || !account,
    });

    // ==========================================
    // MUTATIONS
    // ==========================================

    const [deleteAccount, deleteState] =
        useDeleteGcpAccountMutation();

    // ==========================================
    // VALIDATION
    // ==========================================

    if (!validId) {

        return (
            <div className="rounded-lg border p-6 text-center">

                <p className="text-destructive">
                    Invalid GCP account ID.
                </p>

                <Button
                    variant="outline"
                    className="mt-4"
                    onClick={() =>
                        navigate("/gcp/organizations")
                    }
                >
                    Back to Accounts
                </Button>

            </div>
        );
    }

    if (isLoading || (isFetching && !account)) {

        return (
            <div className="flex min-h-[300px] flex-col items-center justify-center gap-3">

                <Loader2 className="size-7 animate-spin text-muted-foreground" />

                <p className="text-sm text-muted-foreground">
                    Loading Google Cloud account...
                </p>

            </div>
        );
    }

    if (isError || !account) {

        return (
            <div className="rounded-lg border p-6 text-center">

                <p className="text-destructive">
                    Unable to load GCP account.
                </p>

                <Button
                    variant="outline"
                    className="mt-4"
                    onClick={() =>
                        navigate("/gcp/organizations")
                    }
                >
                    Back to Accounts
                </Button>

            </div>
        );
    }

    // ==========================================
    // REMOVE ACCOUNT
    // ==========================================

    const remove = async () => {

        if (
            !window.confirm(
                "Remove this GCP account and its locally stored " +
                "organizations and projects?\n\n" +
                "Actual Google Cloud resources will not be deleted."
            )
        ) {
            return;
        }

        try {

            await deleteAccount(id).unwrap();

            toast.success(
                "GCP account removed successfully"
            );

            navigate("/gcp/organizations");

        } catch {

            toast.error(
                "Unable to remove GCP account"
            );
        }
    };

    // ==========================================
    // DATE FORMATTER
    // ==========================================

    const formatDate = (
        value?: string | null
    ) => {

        if (!value) return "—";

        const date = new Date(value);

        return Number.isNaN(date.getTime())
            ? value
            : date.toLocaleString();
    };

    // ==========================================
    // ACCOUNT DETAILS
    // ==========================================

    const details = [

        {
            label: "Account ID",
            value: account.id,
        },

        {
            label: "Account Name",
            value: account.accountName,
        },

        {
            label: "Service Account Email",
            value: account.clientEmail,
        },

        {
            label: "Home Project ID",
            value: account.homeProjectId,
        },

        {
            label: "Private Key ID",
            value: account.privateKeyId,
        },

        {
            label: "Organizations",
            value: account.organizationCount,
        },

        {
            label: "Projects",
            value: projectsLoading
                ? "Loading..."
                : projectsError
                    ? "Unavailable"
                    : projects.length,
        },

        {
            label: "Last Verified",
            value: formatDate(account.verifiedAt),
        },

        {
            label: "Last Synchronized",
            value: formatDate(account.syncedAt),
        },

        {
            label: "Registered At",
            value: formatDate(account.createdAt),
        },

    ];

    // ==========================================
    // RENDER
    // ==========================================

    return (

        <div className="min-w-0 space-y-6">

            {/* ==================================
                PAGE HEADER
            ================================== */}

            <AppPageHeader
                title={account.accountName}
                subtitle="Google Cloud Account Details"
                icon={<Building2 className="size-5" />}
                actions={

                    <div className="flex flex-wrap items-center gap-2">

                        <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                                navigate("/gcp/organizations")
                            }
                        >

                            <ArrowLeft className="mr-2 size-4" />

                            Back

                        </Button>

                        <SyncGcpOrganizationsButton
                            accountId={id}
                        />

                        <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                                setEditOpen(true)
                            }
                        >

                            <Pencil className="mr-2 size-4" />

                            Edit

                        </Button>

                        <Button
                            type="button"
                            variant="destructive"
                            disabled={deleteState.isLoading}
                            onClick={remove}
                        >

                            {deleteState.isLoading ? (

                                <Loader2 className="mr-2 size-4 animate-spin" />

                            ) : (

                                <Trash2 className="mr-2 size-4" />

                            )}

                            {deleteState.isLoading
                                ? "Removing..."
                                : "Remove"}

                        </Button>

                    </div>
                }
            />

            {/* ==================================
                ACCOUNT INFORMATION
            ================================== */}

            <Card className="min-w-0 gap-0 py-0">

                <CardHeader className="border-b p-5">

                    <div className="flex flex-wrap items-center justify-between gap-3">

                        <div>

                            <h2 className="text-base font-semibold">

                                Account Information

                            </h2>

                            <p className="mt-1 text-sm text-muted-foreground">

                                Registered Google Cloud credentials

                            </p>

                        </div>

                        {account.credentialsVerified ? (

                            <Badge
                                variant="outline"
                                className="gap-1.5 border-green-500/30 bg-green-500/10 text-green-600"
                            >

                                <ShieldCheck className="size-3.5" />

                                Verified

                            </Badge>

                        ) : (

                            <Badge
                                variant="outline"
                                className="gap-1.5 border-amber-500/30 bg-amber-500/10 text-amber-600"
                            >

                                <ShieldAlert className="size-3.5" />

                                Not Verified

                            </Badge>

                        )}

                    </div>

                </CardHeader>

                <CardContent className="grid min-w-0 gap-6 p-6 md:grid-cols-2 xl:grid-cols-3">

                    {details.map(({ label, value }) => (

                        <div
                            key={label}
                            className="min-w-0"
                        >

                            <p className="text-xs text-muted-foreground">

                                {label}

                            </p>

                            <p className="mt-1 break-all text-sm font-medium">

                                {value ?? "—"}

                            </p>

                        </div>

                    ))}

                </CardContent>

            </Card>

            {/* ==================================
                RESOURCES SECTION
            ================================== */}

            <section className="space-y-4">

                <div>

                    <h2 className="text-lg font-semibold">

                        Resources

                    </h2>

                    <p className="mt-1 text-sm text-muted-foreground">

                        Manage resources associated with this
                        Google Cloud account.

                    </p>

                </div>

                <div
                    className="
        grid
        min-w-0
        auto-rows-fr
        grid-cols-1
        items-stretch
        gap-4
        md:grid-cols-2
        xl:grid-cols-3
        2xl:grid-cols-4
    "
                >

                    {/* ======================================
                        ORGANIZATIONS CARD
                    ====================================== */}

                    <AppResourceCard

                        title="Organizations"

                        description="Manage Google Cloud organizations"

                        icon={<Building2 />}

                        color="blue"

                        count={organizations.length}

                        countLabel="Total Organizations"

                        loading={organizationsLoading}

                        fetching={organizationsFetching}

                        error={organizationsError}

                        actions={

                            <SyncGcpOrganizationsButton
                                accountId={id}
                                label="Sync"
                            />

                        }

                        onClick={() => {

                            document
                                .getElementById("gcp-account-organizations")
                                ?.scrollIntoView({
                                    behavior: "smooth",
                                    block: "start",
                                });

                        }}
                    >

                        <Badge
                            variant="outline"
                            className="
                                gap-1
                                rounded-md
                                border-emerald-500/20
                                bg-emerald-500/10
                                px-2
                                py-0.5
                                text-[11px]
                                font-medium
                                text-emerald-700
                                dark:text-emerald-400
                            "
                        >

                            <span className="size-1.5 rounded-full bg-emerald-500" />

                            {
                                organizations.filter(
                                    (organization) =>
                                        organization.state === "ACTIVE"
                                ).length
                            } Active

                        </Badge>

                        <Badge
                            variant="outline"
                            className="
                                rounded-md
                                border-blue-500/20
                                bg-blue-500/10
                                px-2
                                py-0.5
                                text-[11px]
                                font-medium
                                text-blue-700
                                dark:text-blue-400
                            "
                        >

                            Global Resource

                        </Badge>

                    </AppResourceCard>

                    {/* ======================================
                        PROJECTS CARD
                    ====================================== */}

                    <AppResourceCard

                        title="Projects"

                        description="Manage Google Cloud projects"

                        icon={<FolderKanban />}

                        color="violet"

                        count={projects.length}

                        countLabel="Total Projects"

                        loading={projectsLoading}

                        fetching={projectsFetching}

                        error={projectsError}

                        actions={

                            <SyncGcpProjectsButton
                                accountId={id}
                                label="Sync"
                            />

                        }

                        onClick={() =>
                            navigate(`/gcp/projects?accountId=${id}`)
                        }
                    >

                        <Badge
                            variant="outline"
                            className="
                                gap-1
                                rounded-md
                                border-emerald-500/20
                                bg-emerald-500/10
                                px-2
                                py-0.5
                                text-[11px]
                                font-medium
                                text-emerald-700
                                dark:text-emerald-400
                            "
                        >

                            <span className="size-1.5 rounded-full bg-emerald-500" />

                            {
                                projects.filter(
                                    (project) =>
                                        project.state === "ACTIVE"
                                ).length
                            } Active

                        </Badge>

                        <Badge
                            variant="outline"
                            className="
                                rounded-md
                                border-violet-500/20
                                bg-violet-500/10
                                px-2
                                py-0.5
                                text-[11px]
                                font-medium
                                text-violet-700
                                dark:text-violet-400
                            "
                        >

                            {
                                projects.filter(
                                    (project) => !project.parent
                                ).length
                            } Standalone

                        </Badge>

                    </AppResourceCard>

                </div>

            </section>

            {/* ==================================
                ORGANIZATIONS LIST
            ================================== */}

            <section
                id="gcp-account-organizations"
                className="scroll-mt-24 space-y-4"
            >

                <div className="flex flex-wrap items-center justify-between gap-3">

                    <div>

                        <h2 className="text-lg font-semibold">

                            Organizations

                        </h2>

                        <p className="mt-1 text-sm text-muted-foreground">

                            Organizations accessible through this account.

                        </p>

                    </div>

                    {!organizationsLoading &&
                        !organizationsError && (

                            <Badge variant="secondary">

                                {organizations.length} Organizations

                            </Badge>

                        )}

                </div>

                {organizationsLoading && (

                    <div className="flex items-center justify-center gap-3 rounded-lg border p-8">

                        <Loader2 className="size-5 animate-spin text-muted-foreground" />

                        <p className="text-sm text-muted-foreground">

                            Loading organizations...

                        </p>

                    </div>

                )}

                {organizationsError && (

                    <Card>

                        <CardContent className="p-6">

                            <p className="text-sm text-destructive">

                                Unable to load organizations.

                            </p>

                        </CardContent>

                    </Card>

                )}

                {!organizationsLoading &&
                    !organizationsError &&
                    organizations.length === 0 && (

                        <Card className="border-dashed">

                            <CardContent className="flex flex-col items-center justify-center gap-3 p-10 text-center">

                                <div className="rounded-full bg-muted p-4">

                                    <Building2 className="size-7 text-muted-foreground" />

                                </div>

                                <h3 className="font-semibold">

                                    No Organizations Found

                                </h3>

                                <p className="max-w-md text-sm text-muted-foreground">

                                    This account has no visible organizations.
                                    You can still synchronize and manage
                                    standalone Google Cloud projects.

                                </p>

                                <SyncGcpProjectsButton
                                    accountId={id}
                                />

                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                        navigate(
                                            `/gcp/projects?accountId=${id}`
                                        )
                                    }
                                >

                                    <FolderKanban className="mr-2 size-4" />

                                    View Projects

                                </Button>

                            </CardContent>

                        </Card>

                    )}

                {!organizationsLoading &&
                    !organizationsError &&
                    organizations.length > 0 && (

                        <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-3">

                            {organizations.map((organization) => (

                                <GcpOrganizationCard
                                    key={organization.id}
                                    organization={organization}
                                    accountName={account.accountName}
                                />

                            ))}

                        </div>

                    )}

            </section>

            {/* ==================================
                EDIT ACCOUNT MODAL
            ================================== */}

            <GcpAccountFormModal
                open={editOpen}
                account={account}
                onClose={() =>
                    setEditOpen(false)
                }
                onSuccess={() => {

                    dispatch(
                        gcpOrganizationApi.util.invalidateTags([
                            "GcpAccount",
                            "GcpOrganization",
                        ])
                    );

                    setEditOpen(false);
                }}
            />

        </div>
    );
}