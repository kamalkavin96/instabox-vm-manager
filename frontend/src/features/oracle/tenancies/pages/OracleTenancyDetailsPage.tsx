import {
    useState,
    type ReactNode,
} from "react";

import {
    useNavigate,
    useParams,
} from "react-router-dom";

import {
    ArrowLeft,
    Cloud,
    Copy,
    Database,
    FolderTree,
    Globe2,
    KeyRound,
    Pencil,
    Server,
    ShieldCheck,
    Trash2,
    Cpu,
    Loader2,
    type LucideIcon,
} from "lucide-react";

import { toast } from "sonner";

import AppPageHeader from "@/components/common/AppPageHeader";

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
    useGetOracleTenancyQuery,
    useVerifyOracleTenancyMutation,
} from "../api/oracleTenancyApi";

import {
    copyToClipboard,
    formatDate,
    getErrorMessage,
    getRegionLabel,
} from "../utils/tenancy.utils";

import TenancyStatusBadge from "../components/TenancyStatusBadge";
import TenancyFormModal from "../components/TenancyFormModal";
import DeleteTenancyModal from "../components/DeleteTenancyModal";
import SyncTenancyButton from "../components/SyncTenancyButton";
import TenancyRegionsTable from "../components/TenancyRegionsTable";
import TenancyUserDetails from "../components/TenancyUserDetails";
import TenancyJsonPanel from "../components/TenancyJsonPanel";

import {
    useGetOracleCompartmentsByTenancyQuery,
    SyncCompartmentsButton,
} from "../../compartments";

import {
    useGetOracleInstancesByTenancyQuery,
    SyncInstancesButton,
} from "../../instances";

import {
    useGetOracleHeatWaveByTenancyQuery,
    SyncHeatWaveButton,
} from "../../heatwave";

import { DatabaseZap } from "lucide-react";

import {

    useGetOracleBucketsByTenancyQuery,

    SyncBucketsButton,

} from "../../object-storage";


// ======================================================
// Oracle Tenancy Details Page
// ======================================================

export default function OracleTenancyDetailsPage() {

    const {
        tenancyId = "",
    } = useParams<{
        tenancyId: string;
    }>();

    const navigate = useNavigate();


    // --------------------------------------------------
    // Local State
    // --------------------------------------------------

    const [activeTab, setActiveTab] =
        useState("overview");

    const [editOpen, setEditOpen] =
        useState(false);

    const [deleteOpen, setDeleteOpen] =
        useState(false);


    // --------------------------------------------------
    // Tenancy API
    // --------------------------------------------------

    const {

        currentData: tenancy,

        isLoading,

        isFetching,

        error,

        refetch,

    } = useGetOracleTenancyQuery(

        tenancyId,

        {
            skip: !tenancyId,
        },

    );


    // --------------------------------------------------
    // HeatWave API
    // --------------------------------------------------


    const heatWaveQuery =
        useGetOracleHeatWaveByTenancyQuery(
            tenancyId,
            {
                skip: !tenancyId || !tenancy,
            },
        );

    const heatWaveCount =
        heatWaveQuery.currentData?.filter(
            db => db.lifecycleState !== "DELETED",
        ).length;


    // --------------------------------------------------
    // Compartment API
    // --------------------------------------------------

    const compartmentsQuery =
        useGetOracleCompartmentsByTenancyQuery(

            tenancyId,

            {
                skip: !tenancyId || !tenancy,
            },

        );

    const compartmentCount =
        compartmentsQuery.currentData?.filter(

            (item) =>

                !item.rootCompartment &&

                item.lifecycleState !== "DELETED",

        ).length;


    // --------------------------------------------------
    // Compute Instance API
    // --------------------------------------------------

    const instancesQuery =
        useGetOracleInstancesByTenancyQuery(

            tenancyId,

            {
                skip: !tenancyId || !tenancy,
            },

        );

    const instanceCount =
        instancesQuery.currentData?.filter(

            (item) =>
                item.lifecycleState !== "TERMINATED",

        ).length;

    const runningInstanceCount =
        instancesQuery.currentData?.filter(

            (item) =>
                item.lifecycleState === "RUNNING",

        ).length;

    // --------------------------------------------------
    // STORAGE BUCKER API
    // --------------------------------------------------

    const bucketsQuery =
        useGetOracleBucketsByTenancyQuery(

            tenancyId,

            {

                skip: !tenancyId || !tenancy,

            },

        );


    // --------------------------------------------------
    // Mutations
    // --------------------------------------------------

    const [

        verify,

        {
            isLoading: verifying,
        },

    ] = useVerifyOracleTenancyMutation();


    // --------------------------------------------------
    // Event Handlers
    // --------------------------------------------------

    async function handleVerify() {

        if (!tenancyId) return;

        try {

            const result =
                await verify(tenancyId).unwrap();

            if (result.verified) {

                toast.success(result.message);

            } else {

                toast.error(result.message);
            }

        } catch (error) {

            toast.error(

                getErrorMessage(
                    error,
                    "Verification failed",
                ),

            );
        }
    }

    function openResource(resource: string) {

        navigate(
            `/oracle/${resource}?tenancyId=${encodeURIComponent(tenancyId)}`,
        );
    }


    // --------------------------------------------------
    // Loading State
    // --------------------------------------------------

    if (isLoading || (isFetching && !tenancy)) {

        return (

            <div className="space-y-5">

                <Skeleton className="h-16 w-full" />

                <Skeleton className="h-48 w-full" />

                <Skeleton className="h-64 w-full" />

            </div>

        );
    }


    // --------------------------------------------------
    // Error State
    // --------------------------------------------------

    if (error || !tenancy) {

        return (

            <div className="space-y-4">

                <Button

                    variant="ghost"

                    onClick={() =>
                        navigate("/oracle/tenancies")
                    }

                >

                    <ArrowLeft className="size-4" />

                    Back to Tenancies

                </Button>

                <div className="rounded-lg border p-10 text-center">

                    <p className="text-destructive">

                        {getErrorMessage(
                            error,
                            "Oracle tenancy not found",
                        )}

                    </p>

                    {tenancyId && (

                        <Button

                            className="mt-4"

                            variant="outline"

                            disabled={isFetching}

                            onClick={() => void refetch()}

                        >

                            {isFetching && (

                                <Loader2 className="size-4 animate-spin" />

                            )}

                            Retry

                        </Button>

                    )}

                </div>

            </div>

        );
    }


    // ==================================================
    // Page
    // ==================================================

    return (

        <div className="space-y-6">


            {/* Page Header */}

            <AppPageHeader

                title={tenancy.accountName}

                subtitle="Oracle Cloud Infrastructure tenancy management"

                actions={

                    <div className="flex flex-wrap items-center gap-2">

                        <Button

                            variant="outline"

                            onClick={() =>
                                navigate("/oracle/tenancies")
                            }

                        >

                            <ArrowLeft className="size-4" />

                            Back

                        </Button>

                        <SyncTenancyButton
                            tenancyId={tenancyId}
                        />

                        <Button

                            variant="outline"

                            onClick={() =>
                                setEditOpen(true)
                            }

                        >

                            <Pencil className="size-4" />

                            Edit

                        </Button>

                        <Button

                            variant="outline"

                            className="text-destructive"

                            onClick={() =>
                                setDeleteOpen(true)
                            }

                        >

                            <Trash2 className="size-4" />

                            Remove

                        </Button>

                    </div>

                }

            />


            {/* Tenancy Summary */}

            <Card>

                <CardContent className="p-6">

                    <div className="flex flex-wrap items-start gap-5">

                        <div className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-red-500/10 text-red-600">

                            <Cloud className="size-10" />

                        </div>

                        <div className="min-w-0 flex-1">

                            <div className="flex flex-wrap items-center gap-3">

                                <h2 className="text-2xl font-semibold">

                                    {tenancy.accountName}

                                </h2>

                                <TenancyStatusBadge

                                    verified={
                                        tenancy.credentialsVerified
                                    }

                                />

                            </div>

                            <p className="mt-1 text-muted-foreground">

                                {tenancy.tenancyName ?? "Oracle Cloud"}

                            </p>

                            <p className="mt-2 text-sm">

                                {tenancy.description || "No description"}

                            </p>


                            {/* Summary Badges */}

                            <div className="mt-4 flex flex-wrap gap-2">

                                <Badge variant="secondary">

                                    <Globe2 className="mr-1 size-3" />

                                    {getRegionLabel(tenancy.region)}

                                </Badge>

                                <Badge variant="outline">

                                    <KeyRound className="mr-1 size-3" />

                                    RSA API Authentication

                                </Badge>

                                {compartmentCount !== undefined &&
                                    !compartmentsQuery.isError && (

                                        <Badge variant="outline">

                                            <FolderTree className="mr-1 size-3" />

                                            {compartmentCount} Compartments

                                        </Badge>

                                    )}

                                {instanceCount !== undefined &&
                                    !instancesQuery.isError && (

                                        <Badge variant="outline">

                                            <Server className="mr-1 size-3" />

                                            {instanceCount} Instances

                                        </Badge>

                                    )}

                                {runningInstanceCount !== undefined &&
                                    !instancesQuery.isError && (

                                        <Badge
                                            variant="outline"
                                            className="border-emerald-500/30 text-emerald-600"
                                        >

                                            <span className="mr-1.5 size-2 rounded-full bg-emerald-500" />

                                            {runningInstanceCount} Running

                                        </Badge>

                                    )}

                            </div>

                        </div>


                        {/* Verify Credentials */}

                        <Button

                            variant="outline"

                            disabled={verifying}

                            onClick={() =>
                                void handleVerify()
                            }

                        >

                            {verifying ? (

                                <Loader2 className="size-4 animate-spin" />

                            ) : (

                                <ShieldCheck className="size-4" />

                            )}

                            {verifying

                                ? "Verifying..."

                                : "Verify Credentials"

                            }

                        </Button>

                    </div>

                </CardContent>

            </Card>


            {/* Details Tabs */}

            <Tabs

                value={activeTab}

                onValueChange={setActiveTab}

                className="space-y-5"

            >

                <div className="overflow-x-auto">

                    <TabsList>

                        <TabsTrigger value="overview">
                            Overview
                        </TabsTrigger>

                        <TabsTrigger value="credentials">
                            Credentials
                        </TabsTrigger>

                        <TabsTrigger value="regions">
                            Regions
                        </TabsTrigger>

                        <TabsTrigger value="iam-user">
                            IAM User
                        </TabsTrigger>

                        <TabsTrigger value="resources">
                            Resources
                        </TabsTrigger>

                        <TabsTrigger value="raw">
                            Raw JSON
                        </TabsTrigger>

                    </TabsList>

                </div>


                {/* ======================================
                    Overview
                ====================================== */}

                <TabsContent value="overview">

                    <div className="grid gap-5 xl:grid-cols-2">

                        <Card>

                            <CardHeader>

                                <CardTitle>
                                    Tenancy Information
                                </CardTitle>

                            </CardHeader>

                            <CardContent className="space-y-5">

                                <DetailField
                                    label="Account Name"
                                    value={tenancy.accountName}
                                />

                                <DetailField
                                    label="Tenancy Name"
                                    value={tenancy.tenancyName}
                                />

                                <DetailField
                                    label="Tenancy OCID"
                                    value={tenancy.tenancyId}
                                    copyable
                                    mono
                                />

                                <DetailField
                                    label="Description"
                                    value={tenancy.description}
                                />

                            </CardContent>

                        </Card>


                        <Card>

                            <CardHeader>

                                <CardTitle>
                                    Region Information
                                </CardTitle>

                            </CardHeader>

                            <CardContent className="space-y-5">

                                <DetailField
                                    label="Default Region"
                                    value={getRegionLabel(
                                        tenancy.region,
                                    )}
                                />

                                <DetailField
                                    label="Default Region ID"
                                    value={tenancy.region}
                                    copyable
                                />

                                <DetailField
                                    label="Home Region"
                                    value={getRegionLabel(
                                        tenancy.homeRegionName,
                                    )}
                                />

                                <DetailField
                                    label="Home Region Key"
                                    value={tenancy.homeRegionKey}
                                />

                            </CardContent>

                        </Card>


                        <Card className="xl:col-span-2">

                            <CardHeader>

                                <CardTitle>
                                    Activity Information
                                </CardTitle>

                            </CardHeader>

                            <CardContent className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

                                <DetailField
                                    label="Registered At"
                                    value={formatDate(
                                        tenancy.registeredAt,
                                    )}
                                />

                                <DetailField
                                    label="Updated At"
                                    value={formatDate(
                                        tenancy.updatedAt,
                                    )}
                                />

                                <DetailField
                                    label="Last Verified"
                                    value={formatDate(
                                        tenancy.verifiedAt,
                                    )}
                                />

                                <DetailField
                                    label="Last Synchronized"
                                    value={formatDate(
                                        tenancy.syncedAt,
                                    )}
                                />

                            </CardContent>

                        </Card>

                    </div>

                </TabsContent>


                {/* ======================================
                    Credentials
                ====================================== */}

                <TabsContent value="credentials">

                    <Card>

                        <CardHeader>

                            <CardTitle>
                                API Signing Credentials
                            </CardTitle>

                        </CardHeader>

                        <CardContent className="space-y-6">

                            <DetailField
                                label="User OCID"
                                value={tenancy.userId}
                                copyable
                                mono
                            />

                            <DetailField
                                label="Fingerprint"
                                value={tenancy.fingerprint}
                                copyable
                                mono
                            />

                            <DetailField
                                label="Authentication Type"
                                value="RSA API Signing Key"
                            />

                            <DetailField
                                label="Private Key"
                                value="Encrypted on server · Not retrievable"
                            />

                            <DetailField
                                label="Last Verification"
                                value={formatDate(
                                    tenancy.verifiedAt,
                                )}
                            />

                            <div className="flex flex-wrap gap-2 border-t pt-5">

                                <Button

                                    variant="outline"

                                    disabled={verifying}

                                    onClick={() =>
                                        void handleVerify()
                                    }

                                >

                                    {verifying ? (

                                        <Loader2 className="size-4 animate-spin" />

                                    ) : (

                                        <ShieldCheck className="size-4" />

                                    )}

                                    {verifying

                                        ? "Verifying..."

                                        : "Verify Credentials"

                                    }

                                </Button>

                                <Button

                                    onClick={() =>
                                        setEditOpen(true)
                                    }

                                >

                                    <Pencil className="size-4" />

                                    Replace Credentials

                                </Button>

                            </div>

                        </CardContent>

                    </Card>

                </TabsContent>


                {/* ======================================
                    Regions
                ====================================== */}

                <TabsContent value="regions">

                    {activeTab === "regions" && (

                        <TenancyRegionsTable

                            tenancyId={tenancyId}

                            defaultRegion={tenancy.region}

                        />

                    )}

                </TabsContent>


                {/* ======================================
                    IAM User
                ====================================== */}

                <TabsContent value="iam-user">

                    {activeTab === "iam-user" && (

                        <TenancyUserDetails

                            tenancyId={tenancyId}

                        />

                    )}

                </TabsContent>


                {/* ======================================
                    Resources
                ====================================== */}

                <TabsContent value="resources">

                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">


                        {/* Compartments */}

                        <ResourceCard

                            title="Compartments"

                            description="Manage compartments and nested resource groups."

                            icon={FolderTree}

                            count={compartmentCount}

                            loading={compartmentsQuery.isFetching}

                            error={compartmentsQuery.isError}

                            onClick={() =>
                                openResource("compartments")
                            }

                            actions={

                                <SyncCompartmentsButton

                                    tenancyId={tenancyId}

                                />

                            }

                        />


                        {/* Compute Instances */}

                        <ResourceCard

                            title="Compute Instances"

                            description="Create and manage Oracle Cloud virtual machines across all regions."

                            icon={Server}

                            count={instanceCount}

                            loading={instancesQuery.isFetching}

                            error={instancesQuery.isError}

                            metadata={

                                runningInstanceCount !== undefined &&
                                    !instancesQuery.isError ? (

                                    <Badge

                                        variant="outline"

                                        className="border-emerald-500/30 text-emerald-600"

                                    >

                                        {runningInstanceCount} Running

                                    </Badge>

                                ) : null

                            }

                            onClick={() =>
                                openResource("instances")
                            }

                            actions={

                                <SyncInstancesButton

                                    tenancyId={tenancyId}

                                    label="Sync All"

                                />

                            }

                        />


                        {/* Compute Shapes */}

                        <ResourceCard

                            title="Compute Shapes"

                            description="Explore CPU, memory and hardware configurations."

                            icon={Cpu}

                        />


                        {/* MySQL HeatWave */}

                        <ResourceCard

                            title="MySQL HeatWave"

                            description="Manage MySQL database systems, storage, high availability and HeatWave clusters."

                            icon={Database}

                            count={heatWaveCount}

                            loading={heatWaveQuery.isFetching}

                            error={heatWaveQuery.isError}

                            onClick={() =>
                                openResource("heatwave")
                            }

                            actions={

                                <SyncHeatWaveButton

                                    tenancyId={tenancyId}

                                    label="Sync"

                                />

                            }

                        />

                        {/* STORAGE OBJECT BUCKET */}

                        <ResourceCard

                            title="Object Storage"

                            description="Manage buckets, files, storage usage and security."

                            icon={DatabaseZap}

                            count={bucketsQuery.currentData?.length}

                            loading={bucketsQuery.isFetching}

                            error={bucketsQuery.isError}

                            onClick={() => openResource("object-storage")}

                            actions={

                                <SyncBucketsButton

                                    tenancyId={tenancyId}

                                    label="Sync"

                                />

                            }

                        />

                    </div>

                </TabsContent>


                {/* ======================================
                    Raw JSON
                ====================================== */}

                <TabsContent value="raw">

                    {activeTab === "raw" && (

                        <TenancyJsonPanel

                            tenancyId={tenancyId}

                        />

                    )}

                </TabsContent>

            </Tabs>


            {/* Edit Tenancy Modal */}

            <TenancyFormModal

                open={editOpen}

                onOpenChange={setEditOpen}

                tenancy={tenancy}

            />


            {/* Delete Tenancy Modal */}

            <DeleteTenancyModal

                open={deleteOpen}

                onOpenChange={setDeleteOpen}

                tenancy={tenancy}

                onDeleted={() =>

                    navigate(
                        "/oracle/tenancies",
                        {
                            replace: true,
                        },
                    )

                }

            />

        </div>

    );
}


// ======================================================
// Reusable Detail Field
// ======================================================

interface DetailFieldProps {

    label: string;

    value?: string | null;

    copyable?: boolean;

    mono?: boolean;
}

function DetailField({

    label,

    value,

    copyable = false,

    mono = false,

}: DetailFieldProps) {

    return (

        <div className="space-y-1.5">

            <p className="text-sm text-muted-foreground">

                {label}

            </p>

            <div className="flex items-center gap-2">

                <p

                    className={`min-w-0 flex-1 break-all text-sm font-medium ${mono ? "font-mono" : ""
                        }`}

                >

                    {value || "—"}

                </p>

                {copyable && value && (

                    <Button

                        variant="ghost"

                        size="icon"

                        className="size-7 shrink-0"

                        aria-label={`Copy ${label}`}

                        onClick={() =>
                            void copyToClipboard(
                                value,
                                label,
                            )
                        }

                    >

                        <Copy className="size-3.5" />

                    </Button>

                )}

            </div>

        </div>

    );
}


// ======================================================
// Reusable Resource Card
// ======================================================

interface ResourceCardProps {

    title: string;

    description: string;

    icon: LucideIcon;

    count?: number;

    loading?: boolean;

    error?: boolean;

    metadata?: ReactNode;

    actions?: ReactNode;

    onClick?: () => void;
}

function ResourceCard({

    title,

    description,

    icon: Icon,

    count,

    loading = false,

    error = false,

    metadata,

    actions,

    onClick,

}: ResourceCardProps) {

    const isAvailable =
        Boolean(onClick);

    return (

        <Card className="flex h-full flex-col transition-shadow hover:shadow-md">

            <CardContent className="flex flex-1 flex-col gap-4 p-5">


                {/* Icon and Count */}

                <div className="flex items-center justify-between gap-3">

                    <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10">

                        <Icon className="size-6 text-primary" />

                    </div>

                    <div className="flex items-center gap-2">

                        {!isAvailable ? (

                            <Badge variant="secondary">

                                Coming Soon

                            </Badge>

                        ) : loading ? (

                            <Skeleton className="h-8 w-12" />

                        ) : error ? (

                            <Badge

                                variant="outline"

                                className="border-destructive/30 text-destructive"

                            >

                                Unavailable

                            </Badge>

                        ) : count !== undefined ? (

                            <span className="text-2xl font-semibold tabular-nums">

                                {count}

                            </span>

                        ) : (

                            <span className="text-2xl text-muted-foreground">

                                —

                            </span>

                        )}

                    </div>

                </div>


                {/* Resource Information */}

                <div className="flex-1 space-y-2">

                    <h3 className="font-semibold">

                        {title}

                    </h3>

                    <p className="text-sm leading-relaxed text-muted-foreground">

                        {description}

                    </p>

                    {metadata && (

                        <div className="flex flex-wrap gap-2">

                            {metadata}

                        </div>

                    )}

                </div>


                {/* Resource Actions */}

                <div className="flex flex-wrap items-center gap-2 border-t pt-4">

                    {actions}

                    <Button

                        variant="outline"

                        size="sm"

                        className="flex-1"

                        disabled={!isAvailable}

                        onClick={onClick}

                    >

                        Manage {title}

                    </Button>

                </div>

            </CardContent>

        </Card>

    );
}