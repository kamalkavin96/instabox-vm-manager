import { useState } from "react";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import {
    ArrowLeft,
    Cloud,
    Pencil,
    Trash2,
    ShieldCheck,
    Globe2,
    Building2,
    Server,
    Database,
    HardDrive,
    Network,
    Zap,
    KeyRound,
    Loader2,
} from "lucide-react";

import {
    useNavigate,
    useParams,
} from "react-router-dom";

import { useDispatch } from "react-redux";
import { toast } from "sonner";

import AppPageHeader from "@/components/common/AppPageHeader";
import AppResourceCard from "@/components/common/AppResourceCard";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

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
    awsAccountApi,
    useGetAwsAccountQuery,
    useGetAwsAccountIdentityQuery,
    useGetAwsAccountRegionsQuery,
    useVerifyAwsAccountMutation,
    useDeleteAwsAccountMutation,
} from "../api/awsAccountApi";

import AwsAccountFormModal from "../components/AwsAccountFormModal";
import SyncAwsAccountsButton from "../components/SyncAwsAccountsButton";

import {
    useGetAwsDynamoDbTablesByAccountQuery,
    SyncAwsDynamoDbButton,
} from "../../dynamodb";

// ======================================================
// RESOURCE CONFIGURATION
// ======================================================

interface AwsResourceConfig {

    title: string;

    description: string;

    icon: LucideIcon;

    color:
    | "blue"
    | "violet"
    | "green"
    | "amber"
    | "red"
    | "cyan"
    | "orange"
    | "neutral";

    enabled?: boolean;

    count?: number;

    countLabel?: string;

    loading?: boolean;

    fetching?: boolean;

    error?: boolean;

    actions?: ReactNode;

    onClick?: () => void;

    onRetry?: () => void;
}

// ======================================================
// ACCOUNT DETAILS PAGE
// ======================================================

export default function AwsAccountDetailsPage() {

    const navigate = useNavigate();

    const dispatch = useDispatch();

    const { accountId } = useParams<{
        accountId: string;
    }>();

    const id = Number(accountId);

    const valid =
        Number.isSafeInteger(id) && id > 0;

    // ==================================================
    // STATE
    // ==================================================

    const [editOpen, setEditOpen] = useState(false);

    const [tab, setTab] = useState("overview");

    // ==================================================
    // ACCOUNT QUERY
    // ==================================================

    const {
        currentData: account,
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useGetAwsAccountQuery(id, {
        skip: !valid,
    });

    // ==================================================
    // DYNAMODB QUERY
    // ==================================================

    const {
        currentData: dynamoDbTables = [],
        isLoading: dynamoDbLoading,
        isFetching: dynamoDbFetching,
        isError: dynamoDbError,
        refetch: refetchDynamoDb,
    } = useGetAwsDynamoDbTablesByAccountQuery(id, {
        skip: !valid || !account,
    });

    // ==================================================
    // LIVE IDENTITY QUERY
    // ==================================================

    const identityQuery =
        useGetAwsAccountIdentityQuery(id, {
            skip:
                !valid ||
                !account ||
                tab !== "identity",
        });

    // ==================================================
    // REGIONS QUERY
    // ==================================================

    const regionsQuery =
        useGetAwsAccountRegionsQuery(id, {
            skip:
                !valid ||
                !account ||
                tab !== "regions",
        });

    // ==================================================
    // MUTATIONS
    // ==================================================

    const [verify, verifyState] =
        useVerifyAwsAccountMutation();

    const [remove, removeState] =
        useDeleteAwsAccountMutation();

    // ==================================================
    // INVALID ACCOUNT
    // ==================================================

    if (!valid) {

        return (

            <div className="flex min-h-[300px] flex-col items-center justify-center gap-4">

                <Cloud className="size-10 text-muted-foreground" />

                <p className="text-sm text-muted-foreground">
                    Invalid AWS account ID.
                </p>

                <Button
                    variant="outline"
                    onClick={() => navigate("/aws/accounts")}
                >
                    Back to Accounts
                </Button>

            </div>

        );
    }

    // ==================================================
    // LOADING
    // ==================================================

    if (isLoading || (!account && isFetching)) {

        return (

            <div className="flex min-h-[300px] flex-col items-center justify-center gap-3">

                <Loader2 className="size-7 animate-spin text-primary" />

                <p className="text-sm text-muted-foreground">
                    Loading AWS account...
                </p>

            </div>

        );
    }

    // ==================================================
    // ERROR
    // ==================================================

    if (isError || !account) {

        return (

            <div className="flex min-h-[300px] flex-col items-center justify-center gap-4">

                <Cloud className="size-10 text-muted-foreground" />

                <p className="text-sm text-destructive">
                    Unable to load AWS account.
                </p>

                <div className="flex flex-wrap gap-2">

                    <Button
                        variant="outline"
                        onClick={() => navigate("/aws/accounts")}
                    >
                        Back
                    </Button>

                    <Button
                        onClick={() => void refetch()}
                    >
                        Retry
                    </Button>

                </div>

            </div>

        );
    }

    // ==================================================
    // ACCOUNT STATUS
    // ==================================================

    const expired = Boolean(
        account.credentialExpiresAt &&
        new Date(
            account.credentialExpiresAt
        ).getTime() <= Date.now()
    );

    const verified =
        account.credentialsVerified && !expired;

    const busy =
        verifyState.isLoading ||
        removeState.isLoading;

    // ==================================================
    // VERIFY ACCOUNT
    // ==================================================

    const verifyAccount = async () => {

        try {

            await verify(id).unwrap();

            toast.success(
                "AWS credentials verified"
            );

        } catch {

            toast.error(
                "AWS credential verification failed"
            );
        }
    };

    // ==================================================
    // DELETE ACCOUNT
    // ==================================================

    const deleteAccount = async () => {

        const confirmed = window.confirm(
            `Remove ${account.accountName} from Cloud Manager? ` +
            "No resources will be deleted from AWS."
        );

        if (!confirmed) return;

        try {

            await remove(id).unwrap();

            toast.success(
                "AWS account removed successfully"
            );

            navigate("/aws/accounts");

        } catch {

            toast.error(
                "Unable to remove AWS account"
            );
        }
    };

    // ==================================================
    // ACCOUNT INFORMATION
    // ==================================================

    const fields = [

        ["Account Name", account.accountName],

        ["AWS Account Number", account.accountNumber],

        ["Principal ARN", account.principalArn],

        ["Principal ID", account.principalId],

        ["Authentication", account.authenticationType],

        ["Default Region", account.defaultRegion],

        ["Role ARN", account.roleArn],

        ["Credential Expiration", account.credentialExpiresAt],

        ["Verified At", account.verifiedAt],

        ["Last Synchronized", account.syncedAt],

        ["Registered At", account.createdAt],

    ] as const;

    // ==================================================
    // AWS RESOURCES
    // ==================================================

    const resources: AwsResourceConfig[] = [

        // Organizations

        {
            title: "Organizations",
            description: "AWS organizations and member accounts",
            icon: Building2,
            color: "blue",
            enabled: false,
        },

        // IAM

        {
            title: "IAM",
            description: "Users, roles and policies",
            icon: KeyRound,
            color: "green",
            enabled: false,
        },

        // EC2

        {
            title: "EC2 Instances",
            description: "Virtual machine instances",
            icon: Server,
            color: "orange",
            enabled: false,
        },

        // DynamoDB

        {
            title: "DynamoDB",
            description: "Managed NoSQL database tables",
            icon: Database,
            color: "violet",

            enabled: true,

            count: dynamoDbTables.length,

            countLabel: "Total Tables",

            loading: dynamoDbLoading,

            fetching: dynamoDbFetching,

            error: dynamoDbError,

            actions: (

                <SyncAwsDynamoDbButton
                    accountId={id}
                />

            ),

            onClick: () =>
                navigate(
                    `/aws/dynamodb?accountId=${id}`
                ),

            onRetry: () =>
                void refetchDynamoDb(),
        },

        // VPC

        {
            title: "VPC Networks",
            description: "Virtual private cloud networks",
            icon: Network,
            color: "cyan",
            enabled: false,
        },

        // EBS

        {
            title: "EBS Storage",
            description: "Block volumes and snapshots",
            icon: HardDrive,
            color: "violet",
            enabled: false,
        },

        // S3

        {
            title: "S3 Buckets",
            description: "Object storage buckets",
            icon: Database,
            color: "green",
            enabled: false,
        },

        // Lambda

        {
            title: "Lambda Functions",
            description: "Serverless functions",
            icon: Zap,
            color: "orange",
            enabled: false,
        },

        // RDS

        {
            title: "RDS Databases",
            description: "Managed relational databases",
            icon: Database,
            color: "blue",
            enabled: false,
        },

    ];

    // ==================================================
    // PAGE UI
    // ==================================================

    return (

        <div className="min-w-0 space-y-6">

            {/* =========================================
                PAGE HEADER
            ========================================== */}

            <AppPageHeader

                title={account.accountName}

                subtitle={`AWS Account · ${account.accountNumber}`}

                icon={<Cloud className="size-5" />}

                actions={

                    <div className="flex min-w-0 flex-wrap items-center gap-2">

                        {/* Back */}

                        <Button
                            variant="outline"
                            onClick={() =>
                                navigate("/aws/accounts")
                            }
                            className="gap-2"
                        >

                            <ArrowLeft className="size-4" />

                            Back

                        </Button>

                        {/* Verify */}

                        <Button
                            variant="outline"
                            disabled={busy}
                            onClick={verifyAccount}
                            className="gap-2"
                        >

                            {verifyState.isLoading ? (

                                <Loader2 className="size-4 animate-spin" />

                            ) : (

                                <ShieldCheck className="size-4" />

                            )}

                            {verifyState.isLoading
                                ? "Verifying..."
                                : "Verify"}

                        </Button>

                        {/* Synchronize */}

                        <SyncAwsAccountsButton
                            accountId={id}
                            disabled={busy}
                        />

                        {/* Edit */}

                        <Button
                            variant="outline"
                            disabled={busy}
                            onClick={() => setEditOpen(true)}
                            className="gap-2"
                        >

                            <Pencil className="size-4" />

                            Edit

                        </Button>

                        {/* Remove */}

                        <Button
                            variant="destructive"
                            disabled={busy}
                            onClick={deleteAccount}
                            className="gap-2"
                        >

                            {removeState.isLoading ? (

                                <Loader2 className="size-4 animate-spin" />

                            ) : (

                                <Trash2 className="size-4" />

                            )}

                            {removeState.isLoading
                                ? "Removing..."
                                : "Remove"}

                        </Button>

                    </div>

                }

            />

            {/* =========================================
                TABS
            ========================================== */}

            <Tabs
                value={tab}
                onValueChange={setTab}
                className="min-w-0 space-y-4"
            >

                <TabsList className="h-auto max-w-full flex-wrap">

                    <TabsTrigger value="overview">
                        Overview
                    </TabsTrigger>

                    <TabsTrigger value="resources">
                        Resources
                    </TabsTrigger>

                    <TabsTrigger value="regions">
                        Regions
                    </TabsTrigger>

                    <TabsTrigger value="identity">
                        Live Identity
                    </TabsTrigger>

                </TabsList>

                {/* =====================================
                    OVERVIEW TAB
                ====================================== */}

                <TabsContent
                    value="overview"
                    className="min-w-0"
                >

                    <Card className="min-w-0 rounded-xl">

                        <CardHeader>

                            <div className="flex flex-wrap items-center justify-between gap-2">

                                <CardTitle className="text-base">
                                    Account Information
                                </CardTitle>

                                <Badge
                                    variant="outline"
                                    className={
                                        expired
                                            ? "border-red-500/20 bg-red-500/10 text-red-600"
                                            : verified
                                                ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600"
                                                : "border-amber-500/20 bg-amber-500/10 text-amber-600"
                                    }
                                >

                                    {expired
                                        ? "Expired"
                                        : verified
                                            ? "Verified"
                                            : "Unverified"}

                                </Badge>

                            </div>

                        </CardHeader>

                        <CardContent>

                            <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">

                                {fields.map(([label, value]) => (

                                    <div
                                        key={label}
                                        className="
                                            min-w-0 space-y-1
                                            rounded-lg border
                                            bg-muted/20 p-3
                                        "
                                    >

                                        <p className="text-xs text-muted-foreground">
                                            {label}
                                        </p>

                                        <p className="break-all text-sm font-medium">
                                            {value || "—"}
                                        </p>

                                    </div>

                                ))}

                            </div>

                        </CardContent>

                    </Card>

                </TabsContent>

                {/* =====================================
                    RESOURCES TAB
                ====================================== */}

                <TabsContent
                    value="resources"
                    className="min-w-0 space-y-4"
                >

                    <div className="flex flex-wrap items-center justify-between gap-2">

                        <div>

                            <h2 className="text-base font-semibold">
                                AWS Resources
                            </h2>

                            <p className="mt-1 text-xs text-muted-foreground">
                                Manage and synchronize resources
                                associated with this AWS account.
                            </p>

                        </div>

                        <Badge variant="secondary">

                            {
                                resources.filter(
                                    resource => resource.enabled
                                ).length
                            }

                            {" "}Available Services

                        </Badge>

                    </div>

                    <div
                        className="
                            grid min-w-0 auto-rows-fr
                            grid-cols-1 items-stretch gap-4
                            md:grid-cols-2
                            xl:grid-cols-3
                            2xl:grid-cols-4
                        "
                    >

                        {resources.map(resource => {

                            const Icon = resource.icon;

                            return (

                                <AppResourceCard

                                    key={resource.title}

                                    title={resource.title}

                                    description={resource.description}

                                    icon={
                                        <Icon className="size-5" />
                                    }

                                    color={resource.color}

                                    count={resource.count}

                                    countLabel={
                                        resource.countLabel ??
                                        "Resource Inventory"
                                    }

                                    loading={resource.loading}

                                    fetching={resource.fetching}

                                    error={resource.error}

                                    disabled={!resource.enabled}

                                    actions={resource.actions}

                                    onClick={resource.onClick}

                                    onRetry={resource.onRetry}

                                >

                                    {!resource.enabled && (

                                        <Badge variant="secondary">
                                            Coming Soon
                                        </Badge>

                                    )}

                                </AppResourceCard>

                            );

                        })}

                    </div>

                </TabsContent>

                {/* =====================================
                    REGIONS TAB
                ====================================== */}

                <TabsContent
                    value="regions"
                    className="min-w-0 space-y-4"
                >

                    <div className="flex flex-wrap items-center justify-between gap-3">

                        <div>

                            <h2 className="text-base font-semibold">
                                AWS Regions
                            </h2>

                            <p className="mt-1 text-xs text-muted-foreground">
                                Available regions and account opt-in status.
                            </p>

                        </div>

                        <Button
                            variant="outline"
                            disabled={regionsQuery.isFetching}
                            onClick={() =>
                                void regionsQuery.refetch()
                            }
                            className="gap-2"
                        >

                            {regionsQuery.isFetching && (

                                <Loader2 className="size-4 animate-spin" />

                            )}

                            Refresh Regions

                        </Button>

                    </div>

                    {/* Loading */}

                    {regionsQuery.isFetching &&
                        !regionsQuery.currentData && (

                            <div className="flex justify-center py-12">

                                <Loader2 className="size-6 animate-spin text-primary" />

                            </div>

                        )}

                    {/* Error */}

                    {regionsQuery.isError && (

                        <Card className="border-destructive/20">

                            <CardContent className="space-y-3 p-5">

                                <p className="text-sm text-destructive">

                                    Unable to discover regions.
                                    Check ec2:DescribeRegions permission.

                                </p>

                                <Button
                                    variant="outline"
                                    onClick={() =>
                                        void regionsQuery.refetch()
                                    }
                                >

                                    Retry

                                </Button>

                            </CardContent>

                        </Card>

                    )}

                    {/* Empty State */}

                    {!regionsQuery.isFetching &&
                        !regionsQuery.isError &&
                        regionsQuery.currentData?.length === 0 && (

                            <div className="rounded-lg border border-dashed p-8 text-center">

                                <Globe2 className="mx-auto mb-3 size-8 text-muted-foreground" />

                                <p className="text-sm text-muted-foreground">
                                    No AWS regions found.
                                </p>

                            </div>

                        )}

                    {/* Region Cards */}

                    <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">

                        {regionsQuery.currentData?.map(region => (

                            <Card
                                key={region.regionName}
                                className="
                                    min-w-0 gap-0 rounded-xl py-0
                                    transition-colors
                                    hover:border-primary/30
                                "
                            >

                                <CardContent className="space-y-3 p-4">

                                    <div className="flex min-w-0 items-center gap-3">

                                        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-blue-500/20 bg-blue-500/10">

                                            <Globe2 className="size-5 text-blue-500" />

                                        </div>

                                        <div className="min-w-0 flex-1">

                                            <p className="break-all text-sm font-semibold">

                                                {region.regionName}

                                            </p>

                                            {region.regionName ===
                                                account.defaultRegion && (

                                                    <p className="text-[11px] text-muted-foreground">
                                                        Default Region
                                                    </p>

                                                )}

                                        </div>

                                    </div>

                                    <Badge
                                        variant="outline"
                                        className={
                                            region.optInStatus === "not-opted-in"
                                                ? "border-amber-500/20 bg-amber-500/10 text-amber-600"
                                                : "border-emerald-500/20 bg-emerald-500/10 text-emerald-600"
                                        }
                                    >

                                        {region.optInStatus || "Unknown"}

                                    </Badge>

                                    <div className="min-w-0 rounded-md border bg-muted/20 p-2">

                                        <p className="text-[11px] text-muted-foreground">
                                            Endpoint
                                        </p>

                                        <p className="mt-1 break-all font-mono text-xs">

                                            {region.endpoint || "—"}

                                        </p>

                                    </div>

                                </CardContent>

                            </Card>

                        ))}

                    </div>

                </TabsContent>

                {/* =====================================
                    LIVE IDENTITY TAB
                ====================================== */}

                <TabsContent
                    value="identity"
                    className="min-w-0"
                >

                    <Card className="min-w-0 rounded-xl">

                        <CardHeader>

                            <div className="flex flex-wrap items-center justify-between gap-3">

                                <div>

                                    <CardTitle className="text-base">

                                        Live AWS STS Identity

                                    </CardTitle>

                                    <p className="mt-1 text-xs text-muted-foreground">

                                        Identity returned by AWS
                                        Security Token Service.

                                    </p>

                                </div>

                                <Button
                                    variant="outline"
                                    disabled={identityQuery.isFetching}
                                    onClick={() =>
                                        void identityQuery.refetch()
                                    }
                                    className="gap-2"
                                >

                                    {identityQuery.isFetching && (

                                        <Loader2 className="size-4 animate-spin" />

                                    )}

                                    Refresh Identity

                                </Button>

                            </div>

                        </CardHeader>

                        <CardContent className="min-w-0 space-y-4">

                            {identityQuery.isFetching &&
                                !identityQuery.currentData && (

                                    <div className="flex justify-center py-10">

                                        <Loader2 className="size-6 animate-spin text-primary" />

                                    </div>

                                )}

                            {identityQuery.isError && (

                                <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4">

                                    <p className="text-sm text-destructive">

                                        Unable to retrieve AWS identity.
                                        Verify your account credentials.

                                    </p>

                                </div>

                            )}

                            {identityQuery.currentData && (

                                <>

                                    <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2">

                                        <div className="min-w-0 space-y-1 rounded-lg border bg-muted/20 p-3">

                                            <p className="text-xs text-muted-foreground">

                                                AWS Account Number

                                            </p>

                                            <p className="break-all font-mono text-sm font-medium">

                                                {
                                                    identityQuery.currentData
                                                        .accountNumber
                                                }

                                            </p>

                                        </div>

                                        <div className="min-w-0 space-y-1 rounded-lg border bg-muted/20 p-3">

                                            <p className="text-xs text-muted-foreground">

                                                Principal ID

                                            </p>

                                            <p className="break-all font-mono text-sm font-medium">

                                                {
                                                    identityQuery.currentData
                                                        .userId
                                                }

                                            </p>

                                        </div>

                                        <div className="min-w-0 space-y-1 rounded-lg border bg-muted/20 p-3 md:col-span-2">

                                            <p className="text-xs text-muted-foreground">

                                                Principal ARN

                                            </p>

                                            <p className="break-all font-mono text-sm font-medium">

                                                {
                                                    identityQuery.currentData
                                                        .arn
                                                }

                                            </p>

                                        </div>

                                    </div>

                                    <div className="min-w-0 space-y-2">

                                        <h3 className="text-sm font-semibold">

                                            Raw API Response

                                        </h3>

                                        <pre
                                            className="
                                                max-h-[500px]
                                                min-w-0 max-w-full
                                                overflow-auto
                                                rounded-lg border
                                                bg-muted/30 p-4
                                                text-xs
                                            "
                                        >

                                            {JSON.stringify(
                                                identityQuery.currentData,
                                                null,
                                                2
                                            )}

                                        </pre>

                                    </div>

                                </>

                            )}

                        </CardContent>

                    </Card>

                </TabsContent>

            </Tabs>

            {/* =========================================
                EDIT ACCOUNT MODAL
            ========================================== */}

            <AwsAccountFormModal

                open={editOpen}

                account={account}

                onClose={() =>
                    setEditOpen(false)
                }

                onSuccess={() => {

                    dispatch(
                        awsAccountApi.util.invalidateTags([
                            "AwsAccount",
                        ])
                    );

                    setEditOpen(false);
                }}

            />

        </div>

    );
}