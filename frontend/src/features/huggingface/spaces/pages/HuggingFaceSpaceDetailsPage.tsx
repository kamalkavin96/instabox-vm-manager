import { useState, type ReactNode } from "react";

import {
    useNavigate,
    useParams,
} from "react-router-dom";

import { skipToken } from "@reduxjs/toolkit/query";

import {
    Activity,
    ArrowLeft,
    Box,
    Check,
    Clock,
    Copy,
    Cpu,
    Database,
    ExternalLink,
    Globe,
    Heart,
    Layers,
    Loader2,
    Lock,
    RefreshCw,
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

import SpaceStatusBadge from "../components/SpaceStatusBadge";

import {
    useGetHuggingFaceSpaceQuery,
    useSyncHuggingFaceSpaceMutation,
    useGetHuggingFaceSpaceMetadataQuery,
    useGetHuggingFaceSpaceRuntimeQuery,
} from "../api/huggingFaceSpaceApi";

import type {
    HuggingFaceSpaceIdentifier,
    SpaceMetadata,
} from "../types/space.types";

// Reusable information field

interface DetailItemProps {
    label: string;
    value: ReactNode;
}

function DetailItem({
    label,
    value,
}: DetailItemProps) {

    return (
        <div className="space-y-1.5">

            <p className="text-xs font-medium text-muted-foreground">
                {label}
            </p>

            <div className="break-words text-sm font-medium">
                {value ?? "Not available"}
            </div>

        </div>
    );
}

// Reusable section

interface DetailSectionProps {
    title: string;
    description?: string;
    children: ReactNode;
}

function DetailSection({
    title,
    description,
    children,
}: DetailSectionProps) {

    return (
        <div className="rounded-xl border bg-card">

            <div className="border-b p-5">

                <h3 className="font-semibold">
                    {title}
                </h3>

                {description && (
                    <p className="mt-1 text-sm text-muted-foreground">
                        {description}
                    </p>
                )}

            </div>

            <div className="grid grid-cols-1 gap-6 p-5 md:grid-cols-2 xl:grid-cols-3">
                {children}
            </div>

        </div>
    );
}

// Reusable JSON viewer

interface JsonViewerProps {
    title: string;
    data: SpaceMetadata | null | undefined;
    isLoading: boolean;
    isError: boolean;
    onRetry: () => void;
}

function JsonViewer({
    title,
    data,
    isLoading,
    isError,
    onRetry,
}: JsonViewerProps) {

    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {

        if (data == null) return;

        try {

            await navigator.clipboard.writeText(
                JSON.stringify(data, null, 2)
            );

            setCopied(true);

            toast.success("JSON copied to clipboard");

            window.setTimeout(
                () => setCopied(false),
                2000
            );

        } catch {
            toast.error("Unable to copy JSON");
        }
    };

    return (
        <div className="rounded-xl border bg-card">

            <div className="flex items-center justify-between border-b p-4">

                <h3 className="font-semibold">
                    {title}
                </h3>

                <Button
                    variant="outline"
                    size="sm"
                    disabled={data == null || isLoading}
                    onClick={handleCopy}
                >
                    {copied ? (
                        <Check className="size-4 text-emerald-500" />
                    ) : (
                        <Copy className="size-4" />
                    )}

                    {copied ? "Copied" : "Copy JSON"}
                </Button>

            </div>

            {isLoading ? (

                <div className="space-y-3 p-5">

                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-4 w-2/3" />

                </div>

            ) : isError ? (

                <div className="space-y-3 p-8 text-center">

                    <p className="text-sm text-destructive">
                        Unable to load metadata.
                    </p>

                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onRetry}
                    >
                        Try Again
                    </Button>

                </div>

            ) : data == null ? (

                <div className="p-10 text-center text-sm text-muted-foreground">
                    No metadata available.
                </div>

            ) : (

                <pre className="max-h-[650px] overflow-auto rounded-b-xl bg-muted/40 p-5 font-mono text-xs leading-relaxed">
                    {JSON.stringify(data, null, 2)}
                </pre>

            )}

        </div>
    );
}

// Formatting utilities

const formatDate = (value: string | null) =>
    value
        ? new Date(value).toLocaleString()
        : "Not available";

const formatBoolean = (value: boolean | null) =>
    value == null
        ? "Unknown"
        : value ? "Yes" : "No";

const formatBytes = (bytes: number | null): string => {

    if (bytes == null) return "Not available";
    if (bytes === 0) return "0 B";

    const units = ["B", "KB", "MB", "GB", "TB"];

    const index = Math.min(
        Math.floor(Math.log(bytes) / Math.log(1024)),
        units.length - 1
    );

    return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
};

const formatSleepTime = (seconds: number | null) => {

    if (seconds == null) return "Not available";
    if (seconds === -1) return "Never sleep";

    if (seconds >= 3600) {
        return `${seconds / 3600} hours`;
    }

    if (seconds >= 60) {
        return `${seconds / 60} minutes`;
    }

    return `${seconds} seconds`;
};

// Main page

export default function HuggingFaceSpaceDetailsPage() {

    const navigate = useNavigate();

    const {
        accountId,
        owner,
        spaceName,
    } = useParams<{
        accountId: string;
        owner: string;
        spaceName: string;
    }>();

    const [activeTab, setActiveTab] = useState("overview");

    const identifier: HuggingFaceSpaceIdentifier | null =
        accountId && owner && spaceName
            ? {
                  accountId,
                  owner,
                  spaceName,
              }
            : null;

    // Get Space details

    const {
        data: space,
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useGetHuggingFaceSpaceQuery(
        identifier ?? skipToken
    );

    // Fetch metadata only when its tab is selected

    const metadataQuery =
        useGetHuggingFaceSpaceMetadataQuery(
            identifier && activeTab === "space-json"
                ? identifier
                : skipToken
        );

    const runtimeQuery =
        useGetHuggingFaceSpaceRuntimeQuery(
            identifier && activeTab === "runtime-json"
                ? identifier
                : skipToken
        );

    // Individual Space synchronization

    const [syncSpace, { isLoading: isSyncing }] =
        useSyncHuggingFaceSpaceMutation();

    const handleSyncSpace = async () => {

        if (!identifier || isSyncing) return;

        try {

            const updatedSpace =
                await syncSpace(identifier).unwrap();

            toast.success(
                `${updatedSpace.spaceName} synchronized successfully`
            );

        } catch {

            toast.error(
                "Unable to synchronize Space from Hugging Face"
            );
        }
    };

    const handleBack = () => {

        navigate(
            `/huggingface/spaces?accountId=${encodeURIComponent(accountId ?? "")}`
        );
    };

    const handleRefresh = () => {

        refetch();

        if (activeTab === "space-json") {
            metadataQuery.refetch();
        }

        if (activeTab === "runtime-json") {
            runtimeQuery.refetch();
        }
    };

    // Loading state

    if (isLoading) {

        return (
            <div className="space-y-6">

                <Skeleton className="h-12 w-1/3" />
                <Skeleton className="h-40 rounded-xl" />

                <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">

                    {[1, 2, 3, 4].map((item) => (
                        <Skeleton
                            key={item}
                            className="h-24 rounded-xl"
                        />
                    ))}

                </div>

                <Skeleton className="h-72 rounded-xl" />

            </div>
        );
    }

    // Error state

    if (isError || !space || !identifier) {

        return (
            <div className="space-y-4 rounded-xl border p-10 text-center">

                <h2 className="text-lg font-semibold">
                    Space not found
                </h2>

                <p className="text-sm text-muted-foreground">
                    Unable to retrieve the requested Space.
                </p>

                <Button
                    variant="outline"
                    onClick={handleBack}
                >
                    <ArrowLeft className="size-4" />
                    Back to Spaces
                </Button>

            </div>
        );
    }

    // Resource cards

    const resourceCards = [

        {
            label: "Current Hardware",
            value: space.currentHardware || "N/A",
            icon: Cpu,
            color: "text-blue-500",
            background: "bg-blue-500/10",
        },
        {
            label: "Repository Storage",
            value: formatBytes(space.usedStorage),
            icon: Database,
            color: "text-violet-500",
            background: "bg-violet-500/10",
        },
        {
            label: "Replicas",
            value: `${space.currentReplicas ?? "N/A"} / ${space.requestedReplicas ?? "N/A"}`,
            icon: Layers,
            color: "text-emerald-500",
            background: "bg-emerald-500/10",
        },
        {
            label: "Likes",
            value: space.likes ?? "N/A",
            icon: Heart,
            color: "text-red-500",
            background: "bg-red-500/10",
        },
    ];

    return (
        <div className="space-y-6">

            {/* Page Header */}

            <AppPageHeader
                title={space.title || space.spaceName}
                subtitle={space.spaceId}
                actions={
                    <div className="flex flex-wrap items-center gap-2">

                        <Button
                            variant="outline"
                            onClick={handleBack}
                        >
                            <ArrowLeft className="size-4" />
                            Spaces
                        </Button>

                        <Button
                            variant="outline"
                            disabled={isFetching || isSyncing}
                            onClick={handleRefresh}
                        >
                            <RefreshCw
                                className={`size-4 ${
                                    isFetching ? "animate-spin" : ""
                                }`}
                            />
                            Refresh
                        </Button>

                        <Button
                            disabled={isSyncing}
                            onClick={handleSyncSpace}
                        >
                            {isSyncing ? (

                                <Loader2 className="size-4 animate-spin" />

                            ) : (

                                <RefreshCw className="size-4" />

                            )}

                            {isSyncing
                                ? "Synchronizing..."
                                : "Sync Space"}
                        </Button>

                    </div>
                }
            />

            {/* Sync Indicator */}

            {isSyncing && (

                <div className="flex items-center gap-3 rounded-lg border border-blue-500/20 bg-blue-500/5 p-4 text-sm">

                    <Loader2 className="size-4 animate-spin text-blue-500" />

                    <span>
                        Fetching the latest Space details and runtime
                        information from Hugging Face...
                    </span>

                </div>

            )}

            {/* Space Profile */}

            <div className="rounded-xl border bg-card p-6">

                <div className="flex flex-col justify-between gap-5 lg:flex-row">

                    <div className="flex items-start gap-4">

                        <div className="flex size-20 shrink-0 items-center justify-center rounded-2xl border bg-muted text-4xl">
                            {space.emoji || <Box className="size-10" />}
                        </div>

                        <div className="min-w-0 space-y-2">

                            <h2 className="text-xl font-semibold">
                                {space.title || space.spaceName}
                            </h2>

                            <p className="text-sm text-muted-foreground">
                                {space.spaceId}
                            </p>

                            <div className="flex flex-wrap gap-2">

                                <SpaceStatusBadge stage={space.stage} />

                                <Badge
                                    variant="secondary"
                                    className="capitalize"
                                >
                                    {space.sdk || "Unknown SDK"}
                                </Badge>

                                <Badge variant="outline">

                                    {space.privateSpace === true ? (
                                        <Lock className="mr-1 size-3" />
                                    ) : (
                                        <Globe className="mr-1 size-3" />
                                    )}

                                    {space.visibility ??
                                        (space.privateSpace == null
                                            ? "Unknown"
                                            : space.privateSpace
                                                ? "Private"
                                                : "Public")}

                                </Badge>

                            </div>

                            {space.description && (
                                <p className="max-w-xl text-sm text-muted-foreground">
                                    {space.description}
                                </p>
                            )}

                        </div>

                    </div>

                    <div className="flex flex-wrap items-start gap-2">

                        <Button
                            variant="outline"
                            asChild
                        >
                            <a
                                href={space.repositoryUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <ExternalLink className="size-4" />
                                Repository
                            </a>
                        </Button>

                        {space.host && /^https?:\/\//i.test(space.host) && (

                            <Button asChild>

                                <a
                                    href={space.host}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <ExternalLink className="size-4" />
                                    Open App
                                </a>

                            </Button>

                        )}

                    </div>

                </div>

                <div className="mt-5 flex items-center gap-2 border-t pt-4 text-xs text-muted-foreground">

                    <Clock className="size-4" />

                    Last synchronized:{" "}
                    {formatDate(space.syncedAt)}

                </div>

            </div>

            {/* Resource Cards */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                {resourceCards.map((resource) => {

                    const Icon = resource.icon;

                    return (
                        <div
                            key={resource.label}
                            className="flex items-center justify-between gap-3 rounded-xl border bg-card p-5 shadow-sm"
                        >

                            <div className="min-w-0">

                                <p className="text-xs text-muted-foreground">
                                    {resource.label}
                                </p>

                                <h3 className="mt-2 break-words text-xl font-semibold">
                                    {resource.value}
                                </h3>

                            </div>

                            <div className={`rounded-xl p-3 ${resource.background}`}>
                                <Icon className={`size-5 ${resource.color}`} />
                            </div>

                        </div>
                    );
                })}

            </div>

            {/* Tabs */}

            <Tabs
                value={activeTab}
                onValueChange={setActiveTab}
                className="space-y-4"
            >

                <TabsList className="h-auto flex-wrap">

                    <TabsTrigger value="overview">
                        Overview
                    </TabsTrigger>

                    <TabsTrigger value="runtime">
                        Runtime
                    </TabsTrigger>

                    <TabsTrigger value="space-json">
                        Space JSON
                    </TabsTrigger>

                    <TabsTrigger value="runtime-json">
                        Runtime JSON
                    </TabsTrigger>

                </TabsList>

                {/* Overview Tab */}

                <TabsContent
                    value="overview"
                    className="space-y-4"
                >

                    <DetailSection
                        title="Space Information"
                        description="Repository and application configuration."
                    >

                        <DetailItem
                            label="Space ID"
                            value={space.spaceId}
                        />

                        <DetailItem
                            label="Space Name"
                            value={space.spaceName}
                        />

                        <DetailItem
                            label="Author"
                            value={space.author}
                        />

                        <DetailItem
                            label="Account ID"
                            value={space.accountId}
                        />

                        <DetailItem
                            label="SDK"
                            value={space.sdk}
                        />

                        <DetailItem
                            label="SDK Version"
                            value={space.sdkVersion}
                        />

                        <DetailItem
                            label="Visibility"
                            value={space.visibility}
                        />

                        <DetailItem
                            label="Private Repository"
                            value={formatBoolean(space.privateSpace)}
                        />

                        <DetailItem
                            label="Disabled"
                            value={formatBoolean(space.disabled)}
                        />

                        <DetailItem
                            label="Application Host"
                            value={space.host}
                        />

                        <DetailItem
                            label="Repository URL"
                            value={
                                <a
                                    className="break-all text-primary hover:underline"
                                    href={space.repositoryUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    {space.repositoryUrl}
                                </a>
                            }
                        />

                    </DetailSection>

                    <DetailSection
                        title="Timestamps"
                        description="Repository creation, modification and synchronization."
                    >

                        <DetailItem
                            label="Created At"
                            value={formatDate(space.spaceCreatedAt)}
                        />

                        <DetailItem
                            label="Last Modified"
                            value={formatDate(space.spaceUpdatedAt)}
                        />

                        <DetailItem
                            label="Last Synchronized"
                            value={formatDate(space.syncedAt)}
                        />

                    </DetailSection>

                    {/* Tags */}

                    <div className="rounded-xl border bg-card p-5">

                        <h3 className="mb-4 font-semibold">
                            Tags
                        </h3>

                        <div className="flex flex-wrap gap-2">

                            {space.tags?.length ? (

                                space.tags.map((tag) => (
                                    <Badge
                                        key={tag}
                                        variant="secondary"
                                    >
                                        {tag}
                                    </Badge>
                                ))

                            ) : (

                                <p className="text-sm text-muted-foreground">
                                    No tags available
                                </p>

                            )}

                        </div>

                    </div>

                </TabsContent>

                {/* Runtime Tab */}

                <TabsContent
                    value="runtime"
                    className="space-y-4"
                >

                    <DetailSection
                        title="Runtime Status"
                        description="Last synchronized execution state."
                    >

                        <DetailItem
                            label="Current Stage"
                            value={
                                <SpaceStatusBadge stage={space.stage} />
                            }
                        />

                        <DetailItem
                            label="Sleep Timeout"
                            value={formatSleepTime(space.sleepTime)}
                        />

                        <DetailItem
                            label="Last Synchronized"
                            value={formatDate(space.syncedAt)}
                        />

                    </DetailSection>

                    <DetailSection
                        title="Hardware Configuration"
                        description="Current and requested compute resources."
                    >

                        <DetailItem
                            label="Current Hardware"
                            value={space.currentHardware}
                        />

                        <DetailItem
                            label="Requested Hardware"
                            value={space.requestedHardware}
                        />

                        <DetailItem
                            label="Hardware Change"
                            value={
                                !space.currentHardware ||
                                !space.requestedHardware
                                    ? "Unknown"
                                    : space.currentHardware ===
                                        space.requestedHardware
                                        ? "No change requested"
                                        : "Requested hardware differs"
                            }
                        />

                    </DetailSection>

                    <DetailSection
                        title="Storage and Replicas"
                        description="Storage allocation and runtime scaling."
                    >

                        <DetailItem
                            label="Storage Configuration"
                            value={space.storage}
                        />

                        <DetailItem
                            label="Repository Storage Used"
                            value={formatBytes(space.usedStorage)}
                        />

                        <DetailItem
                            label="Current Replicas"
                            value={space.currentReplicas}
                        />

                        <DetailItem
                            label="Requested Replicas"
                            value={space.requestedReplicas}
                        />

                    </DetailSection>

                    <div className="flex items-center gap-3 rounded-xl border bg-muted/30 p-4 text-sm text-muted-foreground">

                        <Activity className="size-5 shrink-0" />

                        Runtime information reflects the last
                        synchronization. Use Sync Space to retrieve
                        the latest status from Hugging Face.

                    </div>

                </TabsContent>

                {/* Complete Space Metadata */}

                <TabsContent value="space-json">

                    <JsonViewer
                        title="Complete Space Metadata"
                        data={metadataQuery.data}
                        isLoading={
                            metadataQuery.isLoading ||
                            metadataQuery.isFetching
                        }
                        isError={metadataQuery.isError}
                        onRetry={() => metadataQuery.refetch()}
                    />

                </TabsContent>

                {/* Complete Runtime Metadata */}

                <TabsContent value="runtime-json">

                    <JsonViewer
                        title="Complete Runtime Metadata"
                        data={runtimeQuery.data}
                        isLoading={
                            runtimeQuery.isLoading ||
                            runtimeQuery.isFetching
                        }
                        isError={runtimeQuery.isError}
                        onRetry={() => runtimeQuery.refetch()}
                    />

                </TabsContent>

            </Tabs>

        </div>
    );
}