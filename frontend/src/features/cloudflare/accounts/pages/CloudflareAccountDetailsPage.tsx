import {
    useState,
    type ReactNode,
} from "react";

import {
    useNavigate,
    useParams,
} from "react-router-dom";

import {
    Cloud,
    ArrowLeft,
    ArrowUpRight,
    Copy,
    KeyRound,
    Trash2,
    Code2,
    Network,
    Globe,
    Server,
    ShieldCheck,
    Loader2,
    AlertCircle,
    type LucideIcon,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import AppPageHeader from "@/components/common/AppPageHeader";

// Account APIs
import {
    useGetCloudflareAccountQuery,
    useGetCloudflareAccountDetailsQuery,
    useGetCloudflareAccountMembersQuery,
    useGetCloudflareAccountRolesQuery,
    useGetCloudflareAccountSubscriptionsQuery,
    useLazyVerifyCloudflareUserTokenQuery,
    useLazyVerifyCloudflareAccountTokenQuery,
} from "../api/cloudflareAccountApi";

// Workers APIs and components
import {
    useGetCloudflareWorkersByAccountQuery,
} from "../../workers/api/cloudflareWorkerApi";

import {
    SyncWorkersButton,
} from "../../workers/components/SyncWorkersButton";

// Account components
import { AccountStatusBadge } from "../components/AccountStatusBadge";
import { EditAccountModal } from "../components/EditAccountModal";
import { DeleteAccountModal } from "../components/DeleteAccountModal";
import { SyncAccountButton } from "../components/SyncAccountButton";

// Utilities
import {
    copyToClipboard,
    formatAccountType,
    formatDate,
    getErrorMessage,
} from "../utils/account.utils";



import {
    SyncZonesButton,
} from "../../zones/components/SyncZonesButton";

import {
    useGetCloudflareZonesByAccountQuery,
} from "../../zones/api/cloudflareZoneApi";
import { useGetCloudflareTunnelsByAccountQuery } from "../../tunnels/api/cloudflareTunnelApi";
import { SyncTunnelsButton } from "../../tunnels";


import { Waypoints } from "lucide-react";

import {
    useGetCloudflareMeshNodesByAccountQuery,
} from "../../mesh/api/cloudflareMeshApi";

import {
    SyncMeshNodesButton,
} from "../../mesh/components/SyncMeshNodesButton";


import { skipToken } from "@reduxjs/toolkit/query";

import { Globe2 } from "lucide-react";

import {
    useGetCloudflareDomainsByAccountQuery,
} from "../../domains/api/cloudflareDomainApi";

import {
    SyncDomainsButton,
} from "../../domains/components/SyncDomainsButton";

/* =========================================================
   DETAIL ROW
   ========================================================= */

interface DetailRowProps {
    label: string;
    children: ReactNode;
}

function DetailRow({
    label,
    children,
}: DetailRowProps) {

    return (
        <div
            className="flex flex-wrap items-center justify-between
                       gap-2 border-b py-3 last:border-b-0"
        >
            <span className="text-sm text-muted-foreground">
                {label}
            </span>

            <div className="break-all text-sm font-medium">
                {children}
            </div>
        </div>
    );
}


/* =========================================================
   REUSABLE RESOURCE CARD
   ========================================================= */

interface ResourceCardProps {
    title: string;
    description: string;
    icon: LucideIcon;

    count?: number;
    loading?: boolean;
    error?: boolean;

    actions?: ReactNode;

    onClick: () => void;
}

function ResourceCard({
    title,
    description,
    icon: Icon,
    count,
    loading = false,
    error = false,
    actions,
    onClick,
}: ResourceCardProps) {

    return (
        <Card
            className="gap-0 py-0 transition-colors
                       hover:border-primary/40"
        >
            <CardContent className="flex h-full flex-col p-4">

                {/* RESOURCE HEADER */}

                <div className="flex items-start gap-3">

                    <div className="rounded-lg bg-orange-500/10 p-2.5">
                        <Icon className="size-5 text-orange-500" />
                    </div>

                    <div className="min-w-0 flex-1">

                        <div className="flex items-center justify-between gap-2">

                            <p className="font-medium">
                                {title}
                            </p>

                            {loading ? (

                                <Skeleton className="h-5 w-8" />

                            ) : error ? (

                                <Badge variant="destructive">
                                    Error
                                </Badge>

                            ) : count !== undefined ? (

                                <Badge variant="secondary">
                                    {count}
                                </Badge>

                            ) : null}

                        </div>

                        <p className="mt-1 text-xs text-muted-foreground">
                            {description}
                        </p>

                    </div>

                </div>

                {/* RESOURCE ACTIONS */}

                <div className="mt-auto space-y-2 pt-4">

                    <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={onClick}
                    >
                        Manage {title}

                        <ArrowUpRight className="size-4" />
                    </Button>

                    {actions && (
                        <div className="flex flex-wrap items-center gap-2">
                            {actions}
                        </div>
                    )}

                </div>

            </CardContent>

        </Card>
    );
}


/* =========================================================
   REUSABLE QUERY STATE
   ========================================================= */

interface QueryStateProps {
    loading: boolean;
    error: boolean;
    empty?: boolean;
    onRetry?: () => void;
    children: ReactNode;
}

function QueryState({
    loading,
    error,
    empty,
    onRetry,
    children,
}: QueryStateProps) {

    if (loading) {

        return (
            <div className="space-y-3 p-4">

                {Array.from({ length: 4 }, (_, index) => (
                    <Skeleton
                        key={index}
                        className="h-10 w-full"
                    />
                ))}

            </div>
        );
    }

    if (error) {

        return (
            <div className="flex flex-col items-center py-10">

                <AlertCircle className="size-8 text-destructive" />

                <p className="mt-3 text-sm text-muted-foreground">
                    Unable to load this resource.
                    Check the API connection and token permissions.
                </p>

                {onRetry && (
                    <Button
                        variant="outline"
                        size="sm"
                        className="mt-3"
                        onClick={onRetry}
                    >
                        Retry
                    </Button>
                )}

            </div>
        );
    }

    if (empty) {

        return (
            <div className="py-10 text-center text-sm text-muted-foreground">
                No records available.
            </div>
        );
    }

    return <>{children}</>;
}


/* =========================================================
   CLOUDFLARE ACCOUNT DETAILS PAGE
   ========================================================= */

export default function CloudflareAccountDetailsPage() {

    const { accountId } = useParams<{
        accountId: string;
    }>();

    const navigate = useNavigate();

    const id = accountId ?? "";


    /* =====================================================
       LOCAL STATE
       ===================================================== */

    const [activeTab, setActiveTab] =
        useState("overview");

    const [editOpen, setEditOpen] =
        useState(false);

    const [deleteOpen, setDeleteOpen] =
        useState(false);

    const [tokenStatus, setTokenStatus] =
        useState<string | null>(null);


    /* =====================================================
       ACCOUNT QUERY
       ===================================================== */

    const {
        data: account,
        isLoading,
        isError,
        refetch,
    } = useGetCloudflareAccountQuery(id, {
        skip: !id,
    });


    /* =====================================================
       WORKERS QUERY
       ===================================================== */

    const workers = useGetCloudflareWorkersByAccountQuery(
        id,
        {
            skip: !id || !account,
        }
    );


    const tunnels = useGetCloudflareTunnelsByAccountQuery(
        id,
        {
            skip: !id || !account,
        }
    );

    const zones = useGetCloudflareZonesByAccountQuery(
        id,
        {
            skip: !id || !account,
        }
    );

    const meshNodesQuery =
        useGetCloudflareMeshNodesByAccountQuery(
            accountId ?? skipToken
        );

    const domainsQuery =
        useGetCloudflareDomainsByAccountQuery(id, {

            skip: !id,

        });


    /* =====================================================
       ACCOUNT RESOURCE QUERIES
       ===================================================== */

    const members = useGetCloudflareAccountMembersQuery(
        id,
        {
            skip: !id || activeTab !== "members",
        }
    );

    const roles = useGetCloudflareAccountRolesQuery(
        id,
        {
            skip: !id || activeTab !== "roles",
        }
    );

    const subscriptions =
        useGetCloudflareAccountSubscriptionsQuery(
            id,
            {
                skip: !id || activeTab !== "subscriptions",
            }
        );

    const details = useGetCloudflareAccountDetailsQuery(
        id,
        {
            skip: !id || activeTab !== "raw",
        }
    );


    /* =====================================================
       TOKEN VERIFICATION QUERIES
       ===================================================== */

    const [
        verifyUserToken,
        { isFetching: verifyingUser },
    ] = useLazyVerifyCloudflareUserTokenQuery();

    const [
        verifyAccountToken,
        { isFetching: verifyingAccount },
    ] = useLazyVerifyCloudflareAccountTokenQuery();


    /* =====================================================
       TOKEN VERIFICATION HANDLER
       ===================================================== */

    const verifyToken = async (
        type: "user" | "account"
    ) => {

        setTokenStatus(null);

        try {

            const response =
                type === "user"
                    ? await verifyUserToken(id).unwrap()
                    : await verifyAccountToken(id).unwrap();

            setTokenStatus(response.status);

            if (response.status === "active") {

                toast.success("API token is active");

            } else {

                toast.warning(
                    `Token status: ${response.status}`
                );
            }

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Token verification failed"
                )
            );
        }
    };


    /* =====================================================
       RESOURCE NAVIGATION
       ===================================================== */

    const openResource = (resource: string) => {

        const params = new URLSearchParams({
            accountId: id,
        });

        navigate(
            `/cloudflare/${resource}?${params.toString()}`
        );
    };


    /* =====================================================
       LOADING STATE
       ===================================================== */

    if (isLoading) {

        return (
            <div className="space-y-5">

                <Skeleton className="h-16 w-full" />

                <Skeleton className="h-40 w-full" />

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                    {Array.from({ length: 4 }, (_, index) => (
                        <Skeleton
                            key={index}
                            className="h-40"
                        />
                    ))}

                </div>

                <div className="grid gap-4 md:grid-cols-2">

                    <Skeleton className="h-64" />

                    <Skeleton className="h-64" />

                </div>

            </div>
        );
    }


    /* =====================================================
       ERROR STATE
       ===================================================== */

    if (!id || isError || !account) {

        return (
            <Card>

                <CardContent className="flex flex-col items-center py-12">

                    <AlertCircle className="size-10 text-destructive" />

                    <h3 className="mt-4 font-semibold">
                        Unable to load account
                    </h3>

                    <div className="mt-4 flex gap-2">

                        <Button
                            variant="outline"
                            onClick={() =>
                                navigate("/cloudflare/accounts")
                            }
                        >
                            Back to Accounts
                        </Button>

                        {id && (
                            <Button onClick={() => refetch()}>
                                Retry
                            </Button>
                        )}

                    </div>

                </CardContent>

            </Card>
        );
    }


    /* =====================================================
       PAGE CONTENT
       ===================================================== */

    return (
        <div className="space-y-6">

            {/* PAGE HEADER */}

            <AppPageHeader
                title={account.name}
                subtitle="Cloudflare account management"
                actions={
                    <div className="flex flex-wrap items-center gap-2">

                        <Button
                            variant="outline"
                            onClick={() =>
                                navigate("/cloudflare/accounts")
                            }
                        >
                            <ArrowLeft className="size-4" />

                            Accounts
                        </Button>

                        <SyncAccountButton
                            accountId={account.accountId}
                        />

                        <Button
                            variant="outline"
                            onClick={() => setEditOpen(true)}
                        >
                            <KeyRound className="size-4" />

                            Update Token
                        </Button>

                        <Button
                            variant="destructive"
                            onClick={() => setDeleteOpen(true)}
                        >
                            <Trash2 className="size-4" />

                            Remove
                        </Button>

                    </div>
                }
            />


            {/* ACCOUNT PROFILE */}

            <Card>

                <CardContent className="flex flex-wrap items-center gap-5 p-5">

                    <div
                        className="flex size-20 items-center
                                   justify-center rounded-2xl
                                   bg-orange-500/10"
                    >
                        <Cloud className="size-12 text-orange-500" />
                    </div>

                    <div className="min-w-0 flex-1">

                        <div className="flex flex-wrap items-center gap-2">

                            <h2 className="text-xl font-semibold">
                                {account.name}
                            </h2>

                            <Badge variant="secondary">
                                {formatAccountType(account.type)}
                            </Badge>

                        </div>

                        <div className="mt-2 flex items-center gap-2">

                            <code className="break-all text-xs text-muted-foreground">
                                {account.accountId}
                            </code>

                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-7"
                                aria-label="Copy account ID"
                                onClick={() =>
                                    copyToClipboard(
                                        account.accountId,
                                        "Account ID"
                                    )
                                }
                            >
                                <Copy className="size-3.5" />
                            </Button>

                        </div>

                        <p className="mt-2 text-xs text-muted-foreground">
                            Last synchronized: {formatDate(account.syncedAt)}
                        </p>

                    </div>

                </CardContent>

            </Card>


            {/* RESOURCE NAVIGATION */}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                {/* WORKERS */}

                <ResourceCard
                    title="Workers"
                    description="Serverless applications"
                    icon={Code2}
                    count={workers.data?.length}
                    loading={workers.isFetching}
                    error={workers.isError}
                    onClick={() => openResource("workers")}
                    actions={
                        <SyncWorkersButton
                            accountId={account.accountId}
                            className="w-full"
                        />
                    }
                />


                {/* TUNNELS */}

                <ResourceCard
                    title="Tunnels"
                    description="Secure network connections"
                    icon={Network}
                    count={tunnels.currentData?.length}
                    loading={tunnels.isFetching}
                    error={tunnels.isError}
                    onClick={() => openResource("tunnels")}
                    actions={

                        <SyncTunnelsButton
                            accountId={account.accountId}
                            className="w-full"
                        />

                    }
                />



                {/* ZONES */}

                <ResourceCard
                    title="Zones"
                    description="Domains and zone configuration"
                    icon={Globe}
                    count={zones.currentData?.length}
                    loading={zones.isFetching}
                    error={zones.isError}
                    onClick={() => openResource("zones")}
                    actions={

                        <SyncZonesButton
                            accountId={account.accountId}
                            className="w-full"
                        />

                    }
                />


                {/* DNS RECORDS */}

                <ResourceCard
                    title="DNS Records"
                    description="DNS and proxy management"
                    icon={Server}
                    onClick={() => openResource("dns-records")}
                />

                {/* MESH */}

                <ResourceCard
                    title="Mesh Nodes"
                    description="Private VM-to-VM networking"
                    icon={Waypoints}
                    count={meshNodesQuery.currentData?.length}
                    loading={meshNodesQuery.isFetching}
                    error={meshNodesQuery.isError}
                    onClick={() =>

                        navigate(
                            `/cloudflare/mesh?accountId=${accountId}`
                        )

                    }
                    actions={
                        accountId && (
                            <SyncMeshNodesButton accountId={accountId} className="w-full" />
                        )
                    }
                />


                {/* Domains */}

                <ResourceCard
                    title="Domains"
                    description="Domain registration and renewal"
                    icon={Globe2}
                    count={domainsQuery.currentData?.length}
                    loading={domainsQuery.isFetching}
                    error={domainsQuery.isError}
                    onClick={() => openResource("domains")}
                    actions={
                        <SyncDomainsButton accountId={id} className="w-full"/>
                    }
                />



            </div>




            {/* ACCOUNT TABS */}

            <Tabs
                value={activeTab}
                onValueChange={setActiveTab}
                className="space-y-4"
            >

                <div className="overflow-x-auto">

                    <TabsList>

                        <TabsTrigger value="overview">
                            Overview
                        </TabsTrigger>

                        <TabsTrigger value="settings">
                            Settings
                        </TabsTrigger>

                        <TabsTrigger value="members">
                            Members
                        </TabsTrigger>

                        <TabsTrigger value="roles">
                            Roles
                        </TabsTrigger>

                        <TabsTrigger value="subscriptions">
                            Subscriptions
                        </TabsTrigger>

                        <TabsTrigger value="raw">
                            Raw JSON
                        </TabsTrigger>

                    </TabsList>

                </div>


                {/* =========================================
                    OVERVIEW TAB
                   ========================================= */}

                <TabsContent value="overview">

                    <div className="grid gap-4 lg:grid-cols-2">

                        {/* ACCOUNT INFORMATION */}

                        <Card>

                            <CardHeader>

                                <CardTitle>
                                    Account Information
                                </CardTitle>

                            </CardHeader>

                            <CardContent>

                                <DetailRow label="Database ID">
                                    {account.id}
                                </DetailRow>

                                <DetailRow label="Account Name">
                                    {account.name}
                                </DetailRow>

                                <DetailRow label="Account Type">
                                    {formatAccountType(account.type)}
                                </DetailRow>

                                <DetailRow label="Created At">
                                    {formatDate(account.accountCreatedAt)}
                                </DetailRow>

                                <DetailRow label="Registered At">
                                    {formatDate(account.registeredAt)}
                                </DetailRow>

                                <DetailRow label="Last Synchronized">
                                    {formatDate(account.syncedAt)}
                                </DetailRow>

                            </CardContent>

                        </Card>


                        {/* SECURITY */}

                        <Card>

                            <CardHeader>

                                <CardTitle className="flex items-center gap-2">

                                    <ShieldCheck className="size-5" />

                                    Security

                                </CardTitle>

                            </CardHeader>

                            <CardContent>

                                <DetailRow label="Two-factor Authentication">

                                    <AccountStatusBadge
                                        enabled={account.enforceTwoFactor}
                                        enabledLabel="Enforced"
                                        disabledLabel="Not enforced"
                                    />

                                </DetailRow>

                                <DetailRow label="API Access">

                                    <AccountStatusBadge
                                        enabled={account.apiAccessEnabled}
                                    />

                                </DetailRow>

                                <DetailRow label="Token Verification">

                                    {tokenStatus ? (

                                        <Badge variant="outline">
                                            {tokenStatus}
                                        </Badge>

                                    ) : (

                                        "Not verified"

                                    )}

                                </DetailRow>

                                <div className="mt-4 flex flex-wrap gap-2">

                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={
                                            verifyingUser ||
                                            verifyingAccount
                                        }
                                        onClick={() =>
                                            verifyToken("user")
                                        }
                                    >
                                        {verifyingUser && (
                                            <Loader2 className="size-4 animate-spin" />
                                        )}

                                        Verify User Token

                                    </Button>

                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={
                                            verifyingUser ||
                                            verifyingAccount
                                        }
                                        onClick={() =>
                                            verifyToken("account")
                                        }
                                    >
                                        {verifyingAccount && (
                                            <Loader2 className="size-4 animate-spin" />
                                        )}

                                        Verify Account Token

                                    </Button>

                                </div>

                            </CardContent>

                        </Card>

                    </div>

                </TabsContent>


                {/* =========================================
                    SETTINGS TAB
                   ========================================= */}

                <TabsContent value="settings">

                    <Card>

                        <CardHeader>

                            <CardTitle>
                                Account Settings
                            </CardTitle>

                        </CardHeader>

                        <CardContent>

                            <DetailRow label="Enforce Two-factor Authentication">

                                <AccountStatusBadge
                                    enabled={account.enforceTwoFactor}
                                />

                            </DetailRow>

                            <DetailRow label="API Access">

                                <AccountStatusBadge
                                    enabled={account.apiAccessEnabled}
                                />

                            </DetailRow>

                            <DetailRow label="Custom Nameservers by Default">

                                <AccountStatusBadge
                                    enabled={
                                        account.useAccountCustomNsByDefault
                                    }
                                />

                            </DetailRow>

                            <DetailRow label="Default Nameservers">
                                {account.defaultNameservers ?? "Not configured"}
                            </DetailRow>

                            <DetailRow label="Access Approval Expiry">
                                {account.accessApprovalExpiry ?? "Not configured"}
                            </DetailRow>

                            <DetailRow label="Abuse Contact Email">
                                {account.abuseContactEmail ?? "Not configured"}
                            </DetailRow>

                        </CardContent>

                    </Card>

                </TabsContent>


                {/* =========================================
                    MEMBERS TAB
                   ========================================= */}

                <TabsContent value="members">

                    <Card>

                        <CardHeader>

                            <CardTitle>
                                Account Members
                            </CardTitle>

                        </CardHeader>

                        <CardContent>

                            <QueryState
                                loading={members.isLoading}
                                error={members.isError}
                                empty={!members.data?.length}
                                onRetry={() => members.refetch()}
                            >

                                <Table>

                                    <TableHeader>

                                        <TableRow>
                                            <TableHead>Name</TableHead>
                                            <TableHead>Email</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Roles</TableHead>
                                        </TableRow>

                                    </TableHeader>

                                    <TableBody>

                                        {members.data?.map((member) => (

                                            <TableRow key={member.id}>

                                                <TableCell>

                                                    {[
                                                        member.user?.first_name,
                                                        member.user?.last_name,
                                                    ]
                                                        .filter(Boolean)
                                                        .join(" ") || "—"}

                                                </TableCell>

                                                <TableCell>
                                                    {member.user?.email ?? "—"}
                                                </TableCell>

                                                <TableCell>

                                                    <Badge variant="outline">
                                                        {member.status ?? "Unknown"}
                                                    </Badge>

                                                </TableCell>

                                                <TableCell>

                                                    <div className="flex flex-wrap gap-1">

                                                        {member.roles?.map((role) => (

                                                            <Badge
                                                                key={role.id}
                                                                variant="secondary"
                                                            >
                                                                {role.name}
                                                            </Badge>

                                                        ))}

                                                    </div>

                                                </TableCell>

                                            </TableRow>

                                        ))}

                                    </TableBody>

                                </Table>

                            </QueryState>

                        </CardContent>

                    </Card>

                </TabsContent>


                {/* =========================================
                    ROLES TAB
                   ========================================= */}

                <TabsContent value="roles">

                    <Card>

                        <CardHeader>

                            <CardTitle>
                                Account Roles
                            </CardTitle>

                        </CardHeader>

                        <CardContent>

                            <QueryState
                                loading={roles.isLoading}
                                error={roles.isError}
                                empty={!roles.data?.length}
                                onRetry={() => roles.refetch()}
                            >

                                <Table>

                                    <TableHeader>

                                        <TableRow>
                                            <TableHead>Role</TableHead>
                                            <TableHead>Description</TableHead>
                                            <TableHead>Role ID</TableHead>
                                        </TableRow>

                                    </TableHeader>

                                    <TableBody>

                                        {roles.data?.map((role) => (

                                            <TableRow key={role.id}>

                                                <TableCell className="font-medium">
                                                    {role.name}
                                                </TableCell>

                                                <TableCell>
                                                    {role.description ?? "—"}
                                                </TableCell>

                                                <TableCell className="font-mono text-xs">
                                                    {role.id}
                                                </TableCell>

                                            </TableRow>

                                        ))}

                                    </TableBody>

                                </Table>

                            </QueryState>

                        </CardContent>

                    </Card>

                </TabsContent>


                {/* =========================================
                    SUBSCRIPTIONS TAB
                   ========================================= */}

                <TabsContent value="subscriptions">

                    <Card>

                        <CardHeader>

                            <CardTitle>
                                Subscriptions
                            </CardTitle>

                        </CardHeader>

                        <CardContent>

                            <QueryState
                                loading={subscriptions.isLoading}
                                error={subscriptions.isError}
                                empty={!subscriptions.data?.length}
                                onRetry={() => subscriptions.refetch()}
                            >

                                <Table>

                                    <TableHeader>

                                        <TableRow>
                                            <TableHead>Plan</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Currency</TableHead>
                                            <TableHead>Reported Price</TableHead>
                                        </TableRow>

                                    </TableHeader>

                                    <TableBody>

                                        {subscriptions.data?.map(
                                            (subscription, index) => (

                                                <TableRow
                                                    key={subscription.id ?? index}
                                                >

                                                    <TableCell>

                                                        {
                                                            subscription.rate_plan
                                                                ?.public_name ??
                                                            subscription.rate_plan
                                                                ?.id ??
                                                            "Unknown"
                                                        }

                                                    </TableCell>

                                                    <TableCell>

                                                        <Badge variant="outline">
                                                            {subscription.state ?? "Unknown"}
                                                        </Badge>

                                                    </TableCell>

                                                    <TableCell>
                                                        {subscription.currency ?? "—"}
                                                    </TableCell>

                                                    <TableCell>
                                                        {subscription.price ?? "—"}
                                                    </TableCell>

                                                </TableRow>

                                            )
                                        )}

                                    </TableBody>

                                </Table>

                            </QueryState>

                        </CardContent>

                    </Card>

                </TabsContent>


                {/* =========================================
                    RAW JSON TAB
                   ========================================= */}

                <TabsContent value="raw">

                    <Card>

                        <CardHeader>

                            <div className="flex items-center justify-between gap-2">

                                <CardTitle>
                                    Raw Account Metadata
                                </CardTitle>

                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={!details.data}
                                    onClick={() =>
                                        copyToClipboard(
                                            JSON.stringify(
                                                details.data,
                                                null,
                                                2
                                            ),
                                            "Account JSON"
                                        )
                                    }
                                >
                                    <Copy className="size-4" />

                                    Copy JSON

                                </Button>

                            </div>

                        </CardHeader>

                        <CardContent>

                            <QueryState
                                loading={details.isLoading}
                                error={details.isError}
                                empty={!details.data}
                                onRetry={() => details.refetch()}
                            >

                                <pre
                                    className="max-h-[600px] overflow-auto
                                               rounded-lg border bg-muted/40
                                               p-4 text-xs leading-relaxed"
                                >
                                    {JSON.stringify(details.data, null, 2)}
                                </pre>

                            </QueryState>

                        </CardContent>

                    </Card>

                </TabsContent>

            </Tabs>


            {/* =============================================
                EDIT ACCOUNT MODAL
               ============================================= */}

            <EditAccountModal
                account={account}
                open={editOpen}
                onOpenChange={(open) => {

                    setEditOpen(open);

                    if (!open) {
                        setTokenStatus(null);
                    }
                }}
            />


            {/* =============================================
                DELETE ACCOUNT MODAL
               ============================================= */}

            <DeleteAccountModal
                account={account}
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                onDeleted={() =>
                    navigate("/cloudflare/accounts", {
                        replace: true,
                    })
                }
            />

        </div>
    );
}