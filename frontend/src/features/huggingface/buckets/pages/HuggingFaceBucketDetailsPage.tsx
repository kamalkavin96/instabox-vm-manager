import { useState } from "react";

import type { ReactNode } from "react";

import {
    useNavigate,
    useParams,
} from "react-router-dom";

import { skipToken } from "@reduxjs/toolkit/query";

import {
    ArrowLeft,
    Database,
    HardDrive,
    Files,
    Globe,
    RefreshCw,
    ExternalLink,
    Copy,
    Check,
    Clock,
    Cloud,
    AlertCircle,
    Trash2,
    Loader2,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs";

import AppPageHeader from "@/components/common/AppPageHeader";

import {
    useGetHuggingFaceBucketQuery,
    useSyncHuggingFaceBucketMutation,
    useGetHuggingFaceBucketMetadataQuery,
    useDeleteHuggingFaceBucketMutation,
} from "../api/huggingFaceBucketApi";

import BucketVisibilityBadge from "../components/BucketVisibilityBadge";
import BucketFileExplorer from "../components/BucketFileExplorer";
import RenameBucketButton from "../components/RenameBucketButton";

import {
    formatBytes,
    formatDate,
    getProviderName,
    getRegionName,
    getBucketDetailsPath,
} from "../utils/bucket.utils";

// --------------------------------------------------
// Detail Item
// --------------------------------------------------

interface DetailItemProps {
    label: string;
    value: ReactNode;
}

const DetailItem = ({
    label,
    value,
}: DetailItemProps) => (

    <div className="min-w-0 space-y-1.5">

        <p className="text-xs font-medium text-muted-foreground">
            {label}
        </p>

        <div className="break-all text-sm font-medium">
            {value ?? "Not available"}
        </div>

    </div>

);

// --------------------------------------------------
// Copy Field
// --------------------------------------------------

interface CopyFieldProps {
    label: string;
    value: string;
}

const CopyField = ({
    label,
    value,
}: CopyFieldProps) => {

    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {

        try {

            await navigator.clipboard.writeText(value);

            setCopied(true);

            toast.success(`${label} copied`);

            window.setTimeout(
                () => setCopied(false),
                1500
            );

        } catch {

            toast.error("Unable to copy value");

        }
    };

    return (

        <div className="space-y-2">

            <p className="text-sm font-medium">
                {label}
            </p>

            <div className="flex items-center gap-2 rounded-lg border bg-muted/30 p-3">

                <code className="min-w-0 flex-1 break-all text-xs">
                    {value}
                </code>

                <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleCopy}
                    title={`Copy ${label}`}
                >

                    {copied
                        ? <Check className="size-4 text-emerald-500" />
                        : <Copy className="size-4" />}

                </Button>

            </div>

        </div>

    );
};

// --------------------------------------------------
// Bucket Details Page
// --------------------------------------------------

const HuggingFaceBucketDetailsPage = () => {

    const navigate = useNavigate();

    const {
        accountId,
        owner,
        bucketName,
    } = useParams<{
        accountId: string;
        owner: string;
        bucketName: string;
    }>();

    const [activeTab, setActiveTab] =
        useState("overview");

    // --------------------------------------------------
    // Bucket identifier
    // --------------------------------------------------

    const identifier =
        accountId && owner && bucketName
            ? { accountId, owner, bucketName }
            : null;

    // --------------------------------------------------
    // Bucket details query
    // --------------------------------------------------

    const {
        currentData: bucket,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetHuggingFaceBucketQuery(
        identifier ?? skipToken
    );

    // --------------------------------------------------
    // Bucket metadata query
    // --------------------------------------------------

    const {
        currentData: metadata,
        isLoading: metadataLoading,
        isFetching: metadataFetching,
        isError: metadataError,
        refetch: refetchMetadata,
    } = useGetHuggingFaceBucketMetadataQuery(

        activeTab === "jsonb" && identifier
            ? identifier
            : skipToken

    );

    // --------------------------------------------------
    // Mutations
    // --------------------------------------------------

    const [
        syncBucket,
        { isLoading: syncing },
    ] = useSyncHuggingFaceBucketMutation();

    const [
        deleteBucket,
        { isLoading: isDeleting },
    ] = useDeleteHuggingFaceBucketMutation();

    // --------------------------------------------------
    // Action state
    // --------------------------------------------------

    const isActionBusy =
        isFetching || syncing || isDeleting;

    // --------------------------------------------------
    // Back to bucket listing
    // --------------------------------------------------

    const handleBack = () => {

        navigate(
            accountId
                ? `/huggingface/buckets?accountId=${encodeURIComponent(accountId)}`
                : "/huggingface/buckets"
        );

    };

    // --------------------------------------------------
    // Synchronize bucket
    // --------------------------------------------------

    const handleSync = async () => {

        if (!identifier) {
            return;
        }

        try {

            const updatedBucket =
                await syncBucket(identifier).unwrap();

            toast.success(
                `${updatedBucket.bucketName} synchronized successfully`
            );

        } catch {

            toast.error(
                "Bucket synchronization failed. If the bucket was deleted remotely, synchronize the account bucket list."
            );

        }
    };

    // --------------------------------------------------
    // Refresh bucket
    // --------------------------------------------------

    const handleRefresh = () => {

        refetch();

        if (activeTab === "jsonb") {

            refetchMetadata();

        }
    };

    // --------------------------------------------------
    // Delete bucket
    // --------------------------------------------------

    const handleDelete = async () => {

        if (!accountId || !owner || !bucketName) {
            return;
        }

        try {

            await deleteBucket({
                accountId,
                owner,
                bucketName,
            }).unwrap();

            toast.success("Bucket deleted successfully");

            navigate("/huggingface/buckets");

        } catch {

            toast.error("Failed to delete bucket");

        }
    };

    // --------------------------------------------------
    // Copy raw JSON
    // --------------------------------------------------

    const handleCopyJson = async () => {

        try {

            await navigator.clipboard.writeText(
                JSON.stringify(metadata, null, 2)
            );

            toast.success("JSON copied");

        } catch {

            toast.error("Unable to copy JSON");

        }
    };

    // --------------------------------------------------
    // Invalid identifier
    // --------------------------------------------------

    if (!identifier) {

        return (

            <div className="space-y-4">

                <Button
                    variant="outline"
                    onClick={handleBack}
                >
                    <ArrowLeft className="size-4" />
                    Back to Buckets
                </Button>

                <p>Invalid bucket identifier.</p>

            </div>

        );
    }

    // --------------------------------------------------
    // Loading state
    // --------------------------------------------------

    if (isLoading || (isFetching && !bucket)) {

        return (

            <div className="space-y-5">

                <Skeleton className="h-16 w-full" />

                <Skeleton className="h-40 w-full" />

                <div className="grid gap-4 md:grid-cols-3">

                    <Skeleton className="h-28" />

                    <Skeleton className="h-28" />

                    <Skeleton className="h-28" />

                </div>

                <Skeleton className="h-80 w-full" />

            </div>

        );
    }

    // --------------------------------------------------
    // Error state
    // --------------------------------------------------

    if (isError || !bucket) {

        const notFound =
            error &&
            "status" in error &&
            error.status === 404;

        return (

            <div className="flex flex-col items-center gap-4 rounded-xl border p-12 text-center">

                <AlertCircle className="size-12 text-muted-foreground" />

                <h3 className="text-lg font-semibold">

                    {notFound
                        ? "Bucket no longer available"
                        : "Unable to load bucket"}

                </h3>

                <p className="text-sm text-muted-foreground">

                    {notFound
                        ? "The bucket may have been removed or renamed during synchronization."
                        : "Unable to retrieve the stored bucket details."}

                </p>

                <div className="flex gap-2">

                    <Button
                        variant="outline"
                        onClick={handleBack}
                    >
                        <ArrowLeft className="size-4" />
                        Back to Buckets
                    </Button>

                    <Button onClick={() => refetch()}>
                        Retry
                    </Button>

                </div>

            </div>

        );
    }

    // --------------------------------------------------
    // Bucket statistics
    // --------------------------------------------------

    const stats = [
        {
            label: "Storage Used",
            value: formatBytes(bucket.size),
            icon: HardDrive,
        },
        {
            label: "Total Files",
            value: bucket.totalFiles?.toLocaleString() ?? "N/A",
            icon: Files,
        },
        {
            label: "CDN Regions",
            value: bucket.cdnRegions?.length ?? 0,
            icon: Globe,
        },
    ];

    // --------------------------------------------------
    // Render
    // --------------------------------------------------

    return (

        <div className="space-y-6">

            <AppPageHeader
                title="Bucket Details"
                subtitle={bucket.bucketId}
                actions={

                    <div className="flex flex-wrap gap-2">

                        {/* Back Button */}

                        <Button
                            variant="outline"
                            onClick={handleBack}
                        >
                            <ArrowLeft className="size-4" />
                            Buckets
                        </Button>

                        {/* Refresh Button */}

                        <Button
                            variant="outline"
                            onClick={handleRefresh}
                            disabled={isActionBusy}
                        >

                            <RefreshCw
                                className={`size-4 ${isFetching ? "animate-spin" : ""}`}
                            />

                            Refresh

                        </Button>

                        {/* Sync Button */}

                        <Button
                            onClick={handleSync}
                            disabled={isActionBusy}
                        >

                            <RefreshCw
                                className={`size-4 ${syncing ? "animate-spin" : ""}`}
                            />

                            {syncing
                                ? "Syncing..."
                                : "Sync"}

                        </Button>

                        {/* Rename Bucket Button */}

                        <RenameBucketButton
                            key={bucket.bucketId}
                            bucket={bucket}
                            disabled={isActionBusy}
                            onSuccess={renamedBucket => {

                                setActiveTab("overview");

                                navigate(
                                    getBucketDetailsPath(renamedBucket),
                                    {
                                        replace: true,
                                    }
                                );

                            }}
                        />

                        {/* Delete Bucket Button */}

                        <Button
                            variant="destructive"
                            onClick={handleDelete}
                            disabled={isActionBusy}
                        >

                            {isDeleting ? (

                                <Loader2 className="size-4 animate-spin" />

                            ) : (

                                <Trash2 className="size-4" />

                            )}

                            {isDeleting
                                ? "Deleting..."
                                : "Delete"}

                        </Button>

                    </div>

                }
            />

            {/* Bucket profile */}

            <div className="rounded-xl border bg-card p-6">

                <div className="flex flex-wrap items-start justify-between gap-4">

                    <div className="flex min-w-0 items-start gap-4">

                        <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">

                            <Database className="size-8" />

                        </div>

                        <div className="min-w-0">

                            <h2 className="break-all text-xl font-bold">
                                {bucket.bucketName}
                            </h2>

                            <p className="mt-1 break-all text-sm text-muted-foreground">
                                {bucket.bucketId}
                            </p>

                            <div className="mt-3 flex flex-wrap gap-2">

                                <BucketVisibilityBadge
                                    privateBucket={bucket.privateBucket}
                                />

                                <Badge variant="secondary">
                                    Storage Bucket
                                </Badge>

                            </div>

                        </div>

                    </div>

                    <Button variant="outline" asChild>

                        <a
                            href={bucket.bucketUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            <ExternalLink className="size-4" />
                            Open Hugging Face
                        </a>

                    </Button>

                </div>

                <div className="mt-5 flex items-center gap-2 text-xs text-muted-foreground">

                    <Clock className="size-4" />

                    Last synchronized: {formatDate(bucket.syncedAt)}

                </div>

            </div>

            {/* Statistics */}

            <div className="grid gap-4 md:grid-cols-3">

                {stats.map(stat => (

                    <div
                        key={stat.label}
                        className="rounded-xl border bg-card p-5"
                    >

                        <div className="flex items-center justify-between">

                            <span className="text-sm text-muted-foreground">
                                {stat.label}
                            </span>

                            <stat.icon className="size-5 text-primary" />

                        </div>

                        <p className="mt-3 text-2xl font-bold">
                            {stat.value}
                        </p>

                    </div>

                ))}

            </div>

            {/* Tabs */}

            <Tabs
                value={activeTab}
                onValueChange={setActiveTab}
                className="space-y-5"
            >

                <TabsList className="flex h-auto w-full flex-wrap justify-start">

                    <TabsTrigger value="overview">
                        Overview
                    </TabsTrigger>

                    <TabsTrigger value="files">
                        Files
                    </TabsTrigger>

                    <TabsTrigger value="cdn">
                        CDN Regions
                    </TabsTrigger>

                    <TabsTrigger value="jsonb">
                        Raw JSON
                    </TabsTrigger>

                </TabsList>

                {/* Overview */}

                <TabsContent
                    value="overview"
                    className="space-y-5"
                >

                    <div className="rounded-xl border bg-card p-6">

                        <h3 className="mb-5 font-semibold">
                            Bucket Information
                        </h3>

                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">

                            <DetailItem
                                label="Database ID"
                                value={bucket.id}
                            />

                            <DetailItem
                                label="Internal ID"
                                value={bucket.internalId}
                            />

                            <DetailItem
                                label="Account ID"
                                value={bucket.accountId}
                            />

                            <DetailItem
                                label="Bucket ID"
                                value={bucket.bucketId}
                            />

                            <DetailItem
                                label="Bucket Name"
                                value={bucket.bucketName}
                            />

                            <DetailItem
                                label="Owner"
                                value={bucket.owner}
                            />

                            <DetailItem
                                label="Author"
                                value={bucket.author}
                            />

                            <DetailItem
                                label="Repository Type"
                                value={bucket.repoType}
                            />

                            <DetailItem
                                label="Visibility"
                                value={
                                    <BucketVisibilityBadge
                                        privateBucket={bucket.privateBucket}
                                    />
                                }
                            />

                            <DetailItem
                                label="Storage Used"
                                value={formatBytes(bucket.size)}
                            />

                            <DetailItem
                                label="Storage in Bytes"
                                value={bucket.size?.toLocaleString()}
                            />

                            <DetailItem
                                label="Total Files"
                                value={bucket.totalFiles?.toLocaleString()}
                            />

                            <DetailItem
                                label="Created At"
                                value={formatDate(bucket.bucketCreatedAt)}
                            />

                            <DetailItem
                                label="Updated At"
                                value={formatDate(bucket.bucketUpdatedAt)}
                            />

                            <DetailItem
                                label="Last Synced"
                                value={formatDate(bucket.syncedAt)}
                            />

                        </div>

                    </div>

                    {/* Connection information */}

                    <div className="space-y-5 rounded-xl border bg-card p-6">

                        <h3 className="font-semibold">
                            Connection Information
                        </h3>

                        <CopyField
                            label="Bucket URL"
                            value={bucket.bucketUrl}
                        />

                        <CopyField
                            label="Bucket URI"
                            value={bucket.bucketUri}
                        />

                    </div>

                </TabsContent>

                {/* File Explorer */}

                <TabsContent value="files">

                    {activeTab === "files" && (

                        <BucketFileExplorer
                            key={bucket.bucketId}
                            identifier={identifier}
                            bucketUri={bucket.bucketUri}
                        />

                    )}

                </TabsContent>

                {/* CDN Regions */}

                <TabsContent value="cdn">

                    <div className="rounded-xl border bg-card p-6">

                        <h3 className="font-semibold">
                            CDN Distribution
                        </h3>

                        <p className="mt-1 text-sm text-muted-foreground">
                            Content delivery regions reported by Hugging Face.
                        </p>

                        {bucket.cdnRegions?.length ? (

                            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                                {bucket.cdnRegions.map((region, index) => (

                                    <div
                                        key={`${region.provider}-${region.region}-${index}`}
                                        className="rounded-xl border bg-muted/20 p-5"
                                    >

                                        <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10">

                                            <Cloud className="size-5 text-primary" />

                                        </div>

                                        <h4 className="mt-3 font-semibold">

                                            {getProviderName(region.provider)}

                                        </h4>

                                        <p className="mt-1 text-sm text-muted-foreground">

                                            {getRegionName(region.region)}

                                        </p>

                                        <div className="mt-4 flex gap-2">

                                            <Badge
                                                variant="outline"
                                                className="uppercase"
                                            >
                                                {region.provider}
                                            </Badge>

                                            <Badge
                                                variant="secondary"
                                                className="uppercase"
                                            >
                                                {region.region}
                                            </Badge>

                                        </div>

                                    </div>

                                ))}

                            </div>

                        ) : (

                            <div className="flex flex-col items-center gap-3 py-12">

                                <Globe className="size-12 text-muted-foreground" />

                                <p className="text-sm text-muted-foreground">
                                    No CDN regions reported
                                </p>

                            </div>

                        )}

                    </div>

                </TabsContent>

                {/* Raw JSON */}

                <TabsContent value="jsonb">

                    <div className="overflow-hidden rounded-xl border bg-card">

                        <div className="flex items-center justify-between border-b p-4">

                            <h3 className="font-semibold">
                                Bucket Source Metadata
                            </h3>

                            <div className="flex gap-2">

                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={metadataFetching}
                                    onClick={() => refetchMetadata()}
                                >

                                    <RefreshCw
                                        className={`size-4 ${metadataFetching ? "animate-spin" : ""}`}
                                    />

                                    Refresh

                                </Button>

                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={!metadata}
                                    onClick={handleCopyJson}
                                >
                                    <Copy className="size-4" />
                                    Copy
                                </Button>

                            </div>

                        </div>

                        {metadataLoading || (metadataFetching && !metadata) ? (

                            <div className="p-4">

                                <Skeleton className="h-64 w-full" />

                            </div>

                        ) : metadataError ? (

                            <div className="flex flex-col items-center gap-3 p-10">

                                <p>Unable to load metadata</p>

                                <Button
                                    variant="outline"
                                    onClick={() => refetchMetadata()}
                                >
                                    Retry
                                </Button>

                            </div>

                        ) : (

                            <pre className="max-h-[600px] overflow-auto bg-muted/30 p-5 text-xs leading-relaxed">

                                {metadata
                                    ? JSON.stringify(metadata, null, 2)
                                    : "No metadata available"}

                            </pre>

                        )}

                    </div>

                </TabsContent>

            </Tabs>

        </div>

    );
};

export default HuggingFaceBucketDetailsPage;