import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
    ArrowLeft,
    ArrowUpRight,
    Building2,
    FolderKanban,
    FolderTree,
    RefreshCw,
    ShieldCheck,
    Loader2,
} from "lucide-react";

import { toast } from "sonner";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";

import {
    Card,
    CardContent,
    CardHeader,
    CardFooter,
} from "@/components/ui/card";

import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs";

import {
    useGetGcpOrganizationQuery,
    useGetGcpOrganizationDetailsQuery,
    useGetGcpOrganizationIamPolicyQuery,
    useSyncGcpOrganizationMutation,
    useTestGcpOrganizationPermissionsMutation,
} from "../api/gcpOrganizationApi";

import {
    useGetGcpProjectsByOrganizationQuery,
    SyncGcpProjectsButton,
} from "../../projects";

export default function GcpOrganizationDetailsPage() {

    // ==========================================
    // ROUTE PARAMETERS
    // ==========================================

    const { accountId, organizationId } = useParams<{
        accountId: string;
        organizationId: string;
    }>();

    const navigate = useNavigate();

    const id = Number(accountId);

    const orgId = organizationId ?? "";

    const valid =
        Number.isSafeInteger(id) &&
        id > 0 &&
        /^\d+$/.test(orgId);

    const args = {
        accountId: id,
        organizationId: orgId,
    };

    const parent = `organizations/${orgId}`;

    // ==========================================
    // LOCAL STATE
    // ==========================================

    const [tab, setTab] = useState("overview");

    const [permissions, setPermissions] = useState(
        "resourcemanager.organizations.get\n" +
        "resourcemanager.organizations.getIamPolicy\n" +
        "resourcemanager.projects.list"
    );

    // ==========================================
    // ORGANIZATION QUERY
    // ==========================================

    const {
        currentData: organization,
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useGetGcpOrganizationQuery(args, {
        skip: !valid,
    });

    // ==========================================
    // PROJECTS QUERY
    // ==========================================

    const {
        currentData: organizationProjects = [],
        isLoading: projectsLoading,
        isFetching: projectsFetching,
        isError: projectsError,
        refetch: refetchProjects,
    } = useGetGcpProjectsByOrganizationQuery(args, {
        skip: !valid || !organization,
    });

    // ==========================================
    // LIVE DETAILS QUERY
    // ==========================================

    const raw = useGetGcpOrganizationDetailsQuery(args, {
        skip: !valid || !organization || tab !== "raw",
    });

    // ==========================================
    // IAM POLICY QUERY
    // ==========================================

    const iam = useGetGcpOrganizationIamPolicyQuery(args, {
        skip: !valid || !organization || tab !== "iam",
    });

    // ==========================================
    // MUTATIONS
    // ==========================================

    const [sync, syncState] =
        useSyncGcpOrganizationMutation();

    const [testPermissions, permissionState] =
        useTestGcpOrganizationPermissionsMutation();

    // ==========================================
    // VALIDATION
    // All hooks must be above this section.
    // ==========================================

    if (!valid) {

        return (
            <div className="rounded-lg border p-6 text-center">

                <p className="text-destructive">
                    Invalid organization identifier.
                </p>

                <Button
                    type="button"
                    variant="outline"
                    className="mt-4"
                    onClick={() =>
                        navigate("/gcp/organizations")
                    }
                >
                    Back to Organizations
                </Button>

            </div>
        );
    }

    if (isLoading || (isFetching && !organization)) {

        return (
            <div className="flex min-h-[300px] flex-col items-center justify-center gap-3">

                <Loader2 className="size-7 animate-spin text-muted-foreground" />

                <p className="text-sm text-muted-foreground">
                    Loading Google Cloud organization...
                </p>

            </div>
        );
    }

    if (isError || !organization) {

        return (
            <div className="space-y-4 rounded-lg border p-6 text-center">

                <p className="text-destructive">
                    Unable to load organization.
                </p>

                <div className="flex flex-wrap justify-center gap-2">

                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => refetch()}
                    >
                        Retry
                    </Button>

                    <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                            navigate("/gcp/organizations")
                        }
                    >
                        Back to Organizations
                    </Button>

                </div>

            </div>
        );
    }

    // ==========================================
    // SYNCHRONIZE ORGANIZATION
    // ==========================================

    const handleSync = async () => {

        try {

            await sync(args).unwrap();

            toast.success(
                "Organization synchronized successfully"
            );

        } catch {

            toast.error(
                "Organization synchronization failed"
            );
        }
    };

    // ==========================================
    // TEST IAM PERMISSIONS
    // ==========================================

    const handleTest = async () => {

        const values = [
            ...new Set(
                permissions
                    .split(/[\n,]+/)
                    .map((value) => value.trim())
                    .filter(Boolean)
            ),
        ];

        if (!values.length) {

            toast.error("Enter at least one permission");

            return;
        }

        if (values.length > 100) {

            toast.error(
                "Maximum 100 permissions per request"
            );

            return;
        }

        try {

            await testPermissions({
                ...args,
                permissions: values,
            }).unwrap();

            toast.success("Permission test completed");

        } catch {

            toast.error("Unable to test permissions");
        }
    };

    // ==========================================
    // PROJECT NAVIGATION
    // ==========================================

    const openProjects = () => {

        const params = new URLSearchParams({
            accountId: String(id),
            parent,
        });

        navigate(`/gcp/projects?${params.toString()}`);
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
    // PROJECT STATISTICS
    // ==========================================

    const activeProjects = organizationProjects.filter(
        (project) => project.state === "ACTIVE"
    ).length;

    const deletedProjects = organizationProjects.filter(
        (project) => project.state === "DELETE_REQUESTED"
    ).length;

    // ==========================================
    // ORGANIZATION INFORMATION
    // ==========================================

    const details = [

        {
            label: "Organization ID",
            value: organization.organizationId,
        },

        {
            label: "Resource Name",
            value: organization.resourceName,
        },

        {
            label: "Display Name",
            value: organization.displayName,
        },

        {
            label: "Directory Customer ID",
            value: organization.directoryCustomerId,
        },

        {
            label: "Account ID",
            value: id,
        },

        {
            label: "State",
            value: organization.state,
        },

        {
            label: "Direct Projects",
            value: projectsLoading
                ? "Loading..."
                : projectsError
                    ? "Unavailable"
                    : organizationProjects.length,
        },

        {
            label: "Created At",
            value: formatDate(
                organization.organizationCreatedAt
            ),
        },

        {
            label: "Updated At",
            value: formatDate(
                organization.organizationUpdatedAt
            ),
        },

        {
            label: "Last Synchronized",
            value: formatDate(
                organization.syncedAt
            ),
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
                title={
                    organization.displayName ||
                    organization.organizationId
                }
                subtitle={`Organization ${organization.organizationId}`}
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

                        <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                                navigate(
                                    `/gcp/organizations/accounts/${id}`
                                )
                            }
                        >

                            Account

                        </Button>

                        <Button
                            type="button"
                            disabled={syncState.isLoading}
                            onClick={handleSync}
                        >

                            <RefreshCw
                                className={`mr-2 size-4 ${
                                    syncState.isLoading
                                        ? "animate-spin"
                                        : ""
                                }`}
                            />

                            {syncState.isLoading
                                ? "Synchronizing..."
                                : "Sync Organization"}

                        </Button>

                    </div>
                }
            />

            {/* ==================================
                STATUS BADGES
            ================================== */}

            <div className="flex flex-wrap items-center gap-2">

                <Badge
                    variant="outline"
                    className={
                        organization.state === "ACTIVE"
                            ? "border-green-500/30 bg-green-500/10 text-green-600"
                            : "border-amber-500/30 bg-amber-500/10 text-amber-600"
                    }
                >

                    {organization.state || "UNKNOWN"}

                </Badge>

                <Badge variant="secondary">

                    Google Cloud Organization

                </Badge>

                {!projectsLoading && !projectsError && (

                    <Badge variant="outline">

                        {organizationProjects.length} Direct Projects

                    </Badge>

                )}

            </div>

            {/* ==================================
                TABS
            ================================== */}

            <Tabs
                value={tab}
                onValueChange={setTab}
                className="min-w-0 space-y-4"
            >

                <TabsList className="h-auto flex-wrap justify-start">

                    <TabsTrigger value="overview">

                        Overview

                    </TabsTrigger>

                    <TabsTrigger value="resources">

                        Resources

                    </TabsTrigger>

                    <TabsTrigger value="iam">

                        IAM Policy

                    </TabsTrigger>

                    <TabsTrigger value="permissions">

                        Permissions

                    </TabsTrigger>

                    <TabsTrigger value="raw">

                        Raw JSON

                    </TabsTrigger>

                </TabsList>

                {/* ==============================
                    OVERVIEW TAB
                ============================== */}

                <TabsContent
                    value="overview"
                    className="min-w-0 space-y-4"
                >

                    <Card className="min-w-0 gap-0 py-0">

                        <CardHeader className="border-b p-5">

                            <h2 className="font-semibold">

                                Organization Information

                            </h2>

                            <p className="text-sm text-muted-foreground">

                                Google Cloud organization metadata

                            </p>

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

                </TabsContent>

                {/* ==============================
                    RESOURCES TAB
                ============================== */}

                <TabsContent
                    value="resources"
                    className="min-w-0 space-y-4"
                >

                    <div>

                        <h2 className="text-lg font-semibold">

                            Organization Resources

                        </h2>

                        <p className="mt-1 text-sm text-muted-foreground">

                            Manage resources belonging to this
                            Google Cloud organization.

                        </p>

                    </div>

                    <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-3">

                        {/* ======================
                            PROJECTS CARD
                        ====================== */}

                        <Card className="min-w-0 gap-0 overflow-hidden py-0">

                            <CardHeader className="p-5">

                                <div className="flex min-w-0 items-start gap-3">

                                    <div className="shrink-0 rounded-lg bg-violet-500/10 p-3">

                                        <FolderKanban className="size-6 text-violet-600" />

                                    </div>

                                    <div className="min-w-0 flex-1">

                                        <h3 className="font-semibold">

                                            Projects

                                        </h3>

                                        <p className="mt-1 text-xs text-muted-foreground">

                                            Direct projects under this organization

                                        </p>

                                    </div>

                                </div>

                            </CardHeader>

                            <CardContent className="flex-1 space-y-3 px-5 pb-5">

                                <p className="text-xs text-muted-foreground">

                                    Total Direct Projects

                                </p>

                                {projectsLoading ? (

                                    <Loader2 className="size-6 animate-spin text-muted-foreground" />

                                ) : projectsError ? (

                                    <div className="space-y-2">

                                        <p className="text-sm text-destructive">

                                            Unable to load projects

                                        </p>

                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => refetchProjects()}
                                        >

                                            Retry

                                        </Button>

                                    </div>

                                ) : (

                                    <div className="flex items-center gap-2">

                                        <p className="text-3xl font-semibold">

                                            {organizationProjects.length}

                                        </p>

                                        {projectsFetching && (

                                            <Loader2 className="size-4 animate-spin text-muted-foreground" />

                                        )}

                                    </div>

                                )}

                                {!projectsLoading && !projectsError && (

                                    <div className="flex flex-wrap gap-2">

                                        <Badge
                                            variant="outline"
                                            className="border-green-500/30 text-green-600"
                                        >

                                            {activeProjects} Active

                                        </Badge>

                                        <Badge
                                            variant="outline"
                                            className="border-amber-500/30 text-amber-600"
                                        >

                                            {deletedProjects} Deletion Requested

                                        </Badge>

                                    </div>

                                )}

                                <p className="text-xs text-muted-foreground">

                                    Projects inside nested folders are
                                    not included in this count.

                                </p>

                            </CardContent>

                            <CardFooter className="flex flex-wrap justify-between gap-2 border-t bg-muted/20 p-4">

                                <SyncGcpProjectsButton
                                    accountId={id}
                                    parent={parent}
                                    label="Sync"
                                />

                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={openProjects}
                                >

                                    Manage

                                    <ArrowUpRight className="ml-2 size-4" />

                                </Button>

                            </CardFooter>

                        </Card>

                        {/* ======================
                            FOLDERS CARD
                        ====================== */}

                        <Card className="min-w-0 gap-0 overflow-hidden py-0">

                            <CardHeader className="p-5">

                                <div className="flex min-w-0 items-start gap-3">

                                    <div className="shrink-0 rounded-lg bg-amber-500/10 p-3">

                                        <FolderTree className="size-6 text-amber-600" />

                                    </div>

                                    <div className="min-w-0 flex-1">

                                        <h3 className="font-semibold">

                                            Folders

                                        </h3>

                                        <p className="mt-1 text-xs text-muted-foreground">

                                            Manage nested organization folders

                                        </p>

                                    </div>

                                </div>

                            </CardHeader>

                            <CardContent className="flex-1 space-y-3 px-5 pb-5">

                                <p className="text-xs text-muted-foreground">

                                    Total Folders

                                </p>

                                <p className="text-3xl font-semibold text-muted-foreground">

                                    —

                                </p>

                                <Badge variant="secondary">

                                    Coming Soon

                                </Badge>

                            </CardContent>

                            <CardFooter className="justify-end border-t bg-muted/20 p-4">

                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled
                                >

                                    Manage

                                    <ArrowUpRight className="ml-2 size-4" />

                                </Button>

                            </CardFooter>

                        </Card>

                        {/* ======================
                            IAM MANAGEMENT CARD
                        ====================== */}

                        <Card className="min-w-0 gap-0 overflow-hidden py-0">

                            <CardHeader className="p-5">

                                <div className="flex min-w-0 items-start gap-3">

                                    <div className="shrink-0 rounded-lg bg-green-500/10 p-3">

                                        <ShieldCheck className="size-6 text-green-600" />

                                    </div>

                                    <div className="min-w-0 flex-1">

                                        <h3 className="font-semibold">

                                            IAM Management

                                        </h3>

                                        <p className="mt-1 text-xs text-muted-foreground">

                                            View policies and test permissions

                                        </p>

                                    </div>

                                </div>

                            </CardHeader>

                            <CardContent className="flex-1 space-y-3 px-5 pb-5">

                                <Badge
                                    variant="outline"
                                    className="border-green-500/30 text-green-600"
                                >

                                    Read Access Supported

                                </Badge>

                                <p className="text-xs text-muted-foreground">

                                    IAM policy editing will be supported
                                    in the IAM Management module.

                                </p>

                            </CardContent>

                            <CardFooter className="flex flex-wrap justify-between gap-2 border-t bg-muted/20 p-4">

                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        setTab("permissions")
                                    }
                                >

                                    Test Permissions

                                </Button>

                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        setTab("iam")
                                    }
                                >

                                    View Policy

                                    <ArrowUpRight className="ml-2 size-4" />

                                </Button>

                            </CardFooter>

                        </Card>

                    </div>

                </TabsContent>

                {/* ==============================
                    IAM POLICY TAB
                ============================== */}

                <TabsContent
                    value="iam"
                    className="min-w-0"
                >

                    <Card className="min-w-0 gap-0 py-0">

                        <CardHeader className="border-b p-5">

                            <div className="flex flex-wrap items-center justify-between gap-3">

                                <div>

                                    <h3 className="font-semibold">

                                        Organization IAM Policy

                                    </h3>

                                    <p className="mt-1 text-sm text-muted-foreground">

                                        Live IAM policy from Google Cloud

                                    </p>

                                </div>

                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={iam.isFetching}
                                    onClick={() => iam.refetch()}
                                >

                                    <RefreshCw
                                        className={`mr-2 size-4 ${
                                            iam.isFetching
                                                ? "animate-spin"
                                                : ""
                                        }`}
                                    />

                                    Refresh

                                </Button>

                            </div>

                        </CardHeader>

                        <CardContent className="min-w-0 p-5">

                            {iam.isFetching && (

                                <div className="flex items-center gap-2 text-sm text-muted-foreground">

                                    <Loader2 className="size-4 animate-spin" />

                                    Loading IAM policy...

                                </div>

                            )}

                            {iam.isError && (

                                <p className="text-sm text-destructive">

                                    Unable to read IAM policy.
                                    Check service account permissions.

                                </p>

                            )}

                            {iam.currentData && !iam.isError && (

                                <pre className="max-h-[600px] max-w-full overflow-auto rounded-md bg-muted p-4 font-mono text-xs">

                                    {JSON.stringify(
                                        iam.currentData,
                                        null,
                                        2
                                    )}

                                </pre>

                            )}

                        </CardContent>

                    </Card>

                </TabsContent>

                {/* ==============================
                    PERMISSIONS TAB
                ============================== */}

                <TabsContent
                    value="permissions"
                    className="min-w-0"
                >

                    <Card className="min-w-0 gap-0 py-0">

                        <CardHeader className="border-b p-5">

                            <h3 className="font-semibold">

                                Test IAM Permissions

                            </h3>

                            <p className="text-sm text-muted-foreground">

                                Check permissions granted to the
                                registered service account.

                            </p>

                        </CardHeader>

                        <CardContent className="min-w-0 space-y-4 p-5">

                            <Textarea
                                value={permissions}
                                disabled={permissionState.isLoading}
                                placeholder="Enter one permission per line"
                                className="h-40 min-h-40 max-w-full resize-none overflow-auto font-mono text-xs"
                                onChange={(event) => {

                                    setPermissions(
                                        event.target.value
                                    );

                                    permissionState.reset();
                                }}
                            />

                            <p className="text-xs text-muted-foreground">

                                Enter permissions separated by new lines
                                or commas. Maximum 100 permissions.

                            </p>

                            <Button
                                type="button"
                                disabled={
                                    permissionState.isLoading ||
                                    !permissions.trim()
                                }
                                onClick={handleTest}
                            >

                                {permissionState.isLoading ? (

                                    <Loader2 className="mr-2 size-4 animate-spin" />

                                ) : (

                                    <ShieldCheck className="mr-2 size-4" />

                                )}

                                {permissionState.isLoading
                                    ? "Testing..."
                                    : "Test Permissions"}

                            </Button>

                            {permissionState.data && (

                                <div className="min-w-0 space-y-2">

                                    <h4 className="text-sm font-medium">

                                        Permission Test Result

                                    </h4>

                                    <pre className="max-h-[500px] max-w-full overflow-auto rounded-md bg-muted p-4 font-mono text-xs">

                                        {JSON.stringify(
                                            permissionState.data,
                                            null,
                                            2
                                        )}

                                    </pre>

                                </div>

                            )}

                        </CardContent>

                    </Card>

                </TabsContent>

                {/* ==============================
                    RAW JSON TAB
                ============================== */}

                <TabsContent
                    value="raw"
                    className="min-w-0"
                >

                    <Card className="min-w-0 gap-0 py-0">

                        <CardHeader className="border-b p-5">

                            <div className="flex flex-wrap items-center justify-between gap-3">

                                <div>

                                    <h3 className="font-semibold">

                                        Live Organization Details

                                    </h3>

                                    <p className="mt-1 text-sm text-muted-foreground">

                                        Raw Google Cloud Resource Manager response

                                    </p>

                                </div>

                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={raw.isFetching}
                                    onClick={() => raw.refetch()}
                                >

                                    <RefreshCw
                                        className={`mr-2 size-4 ${
                                            raw.isFetching
                                                ? "animate-spin"
                                                : ""
                                        }`}
                                    />

                                    Refresh

                                </Button>

                            </div>

                        </CardHeader>

                        <CardContent className="min-w-0 p-5">

                            {raw.isFetching && (

                                <div className="flex items-center gap-2 text-sm text-muted-foreground">

                                    <Loader2 className="size-4 animate-spin" />

                                    Loading organization details...

                                </div>

                            )}

                            {raw.isError && (

                                <p className="text-sm text-destructive">

                                    Unable to load organization details.

                                </p>

                            )}

                            {raw.currentData && !raw.isError && (

                                <pre className="max-h-[600px] max-w-full overflow-auto rounded-md bg-muted p-4 font-mono text-xs">

                                    {JSON.stringify(
                                        raw.currentData,
                                        null,
                                        2
                                    )}

                                </pre>

                            )}

                        </CardContent>

                    </Card>

                </TabsContent>

            </Tabs>

        </div>
    );
}