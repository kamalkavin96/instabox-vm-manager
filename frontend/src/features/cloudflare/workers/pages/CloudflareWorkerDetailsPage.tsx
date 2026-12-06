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
    Code2,
    Copy,
    Pencil,
    Trash2,
    AlertCircle,
} from "lucide-react";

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

import AppPageHeader from "@/components/common/AppPageHeader";

import {
    AccountStatusBadge,
} from "../../accounts/components/AccountStatusBadge";

import {
    useGetCloudflareWorkerQuery,
    useGetCloudflareWorkerDetailsQuery,
    useGetCloudflareWorkerSchedulesQuery,
} from "../api/cloudflareWorkerApi";

import { EditWorkerModal } from "../components/EditWorkerModal";
import { DeleteWorkerModal } from "../components/DeleteWorkerModal";
import { SyncWorkerButton } from "../components/SyncWorkersButton";
import { WorkerSourceEditor } from "../components/WorkerSourceEditor";
import { WorkerSecrets } from "../components/WorkerSecrets";
import { WorkerBindings } from "../components/WorkerBindings";
import { WorkerVersions } from "../components/WorkerVersions";
import { WorkerDeployments } from "../components/WorkerDeployments";
import { WorkerDomains } from "../components/WorkerDomains";
import { WorkerSettings } from "../components/WorkerSettings";
import { WorkerJsonPanel } from "../components/WorkerJsonPanel";

import type {
    CloudflareWorker,
    WorkerIdentifier,
} from "../types/worker.types";

import {
    formatDate,
    copyToClipboard,
} from "../utils/worker.utils";

interface DetailRowProps {
    label: string;
    children: ReactNode;
}

function DetailRow({
    label,
    children,
}: DetailRowProps) {

    return (
        <div className="flex flex-wrap items-center justify-between
                        gap-2 border-b py-3 last:border-b-0">

            <span className="text-sm text-muted-foreground">
                {label}
            </span>

            <div className="break-all text-sm font-medium">
                {children}
            </div>

        </div>
    );
}

function WorkerOverview({
    worker,
}: {
    worker: CloudflareWorker;
}) {

    return (
        <div className="grid gap-4 lg:grid-cols-2">

            <Card>

                <CardHeader>
                    <CardTitle>Worker Information</CardTitle>
                </CardHeader>

                <CardContent>

                    <DetailRow label="Database ID">
                        {worker.id}
                    </DetailRow>

                    <DetailRow label="Worker Name">
                        {worker.name}
                    </DetailRow>

                    <DetailRow label="Worker ID">
                        {worker.workerId}
                    </DetailRow>

                    <DetailRow label="Account ID">
                        {worker.accountId}
                    </DetailRow>

                    <DetailRow label="Created">
                        {formatDate(worker.workerCreatedAt)}
                    </DetailRow>

                    <DetailRow label="Updated">
                        {formatDate(worker.workerUpdatedAt)}
                    </DetailRow>

                    <DetailRow label="Deployed">
                        {formatDate(worker.workerDeployedAt)}
                    </DetailRow>

                    <DetailRow label="Last Synchronized">
                        {formatDate(worker.syncedAt)}
                    </DetailRow>

                </CardContent>

            </Card>

            <Card>

                <CardHeader>
                    <CardTitle>Worker Configuration</CardTitle>
                </CardHeader>

                <CardContent>

                    <DetailRow label="Observability">

                        <AccountStatusBadge
                            enabled={worker.observabilityEnabled}
                        />

                    </DetailRow>

                    <DetailRow label="Workers.dev Subdomain">

                        <AccountStatusBadge
                            enabled={worker.subdomainEnabled}
                        />

                    </DetailRow>

                    <DetailRow label="Preview URLs">

                        <AccountStatusBadge
                            enabled={worker.previewsEnabled}
                        />

                    </DetailRow>

                    <DetailRow label="Logpush">

                        <AccountStatusBadge
                            enabled={worker.logpush}
                        />

                    </DetailRow>

                    <DetailRow label="Tail Consumers">
                        {worker.tailConsumers?.length ?? 0}
                    </DetailRow>

                    <div className="mt-4 space-y-2">

                        <p className="text-sm text-muted-foreground">
                            Tags
                        </p>

                        <div className="flex flex-wrap gap-2">

                            {worker.tags?.map((tag) => (

                                <Badge key={tag} variant="secondary">
                                    {tag}
                                </Badge>

                            ))}

                            {!worker.tags?.length && (
                                <span className="text-sm">
                                    No tags
                                </span>
                            )}

                        </div>

                    </div>

                </CardContent>

            </Card>

        </div>
    );
}

function WorkerTriggers(args: WorkerIdentifier) {

    const query =
        useGetCloudflareWorkerSchedulesQuery(args);

    return (
        <WorkerJsonPanel
            title="Cron Schedules"
            data={query.data}
            loading={query.isFetching}
            error={query.isError}
            onRefresh={() => query.refetch()}
        />
    );
}

function WorkerRawDetails(args: WorkerIdentifier) {

    const query =
        useGetCloudflareWorkerDetailsQuery(args);

    return (
        <WorkerJsonPanel
            title="Raw Worker Metadata"
            data={query.data}
            loading={query.isFetching}
            error={query.isError}
            onRefresh={() => query.refetch()}
        />
    );
}

export default function CloudflareWorkerDetailsPage() {

    const {
        accountId,
        workerId,
    } = useParams<{
        accountId: string;
        workerId: string;
    }>();

    const navigate = useNavigate();

    const args: WorkerIdentifier = {
        accountId: accountId ?? "",
        workerId: workerId ?? "",
    };

    const [activeTab, setActiveTab] =
        useState("overview");

    const [editOpen, setEditOpen] = useState(false);

    const [deleteOpen, setDeleteOpen] = useState(false);

    const query = useGetCloudflareWorkerQuery(args, {
        skip: !accountId || !workerId,
    });

    const worker = query.currentData;

    const goBack = () => {

        const params = new URLSearchParams({
            accountId: args.accountId,
        });

        navigate(
            `/cloudflare/workers?${params.toString()}`
        );
    };

    if (query.isLoading || (query.isFetching && !worker)) {
        return (
            <div className="space-y-5">

                <Skeleton className="h-16 w-full" />

                <Skeleton className="h-36 w-full" />

                <div className="grid gap-4 md:grid-cols-2">

                    <Skeleton className="h-80" />

                    <Skeleton className="h-80" />

                </div>

            </div>
        );
    }

    if (!worker || query.isError) {

        return (
            <Card>
                <CardContent className="flex flex-col items-center py-12">

                    <AlertCircle className="size-10 text-destructive" />

                    <h3 className="mt-4 font-semibold">
                        Unable to load Worker
                    </h3>

                    <div className="mt-4 flex gap-2">

                        <Button variant="outline" onClick={goBack}>
                            Back to Workers
                        </Button>

                        {accountId && workerId && (

                            <Button onClick={() => query.refetch()}>
                                Retry
                            </Button>

                        )}

                    </div>

                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-6">

            <AppPageHeader
                title={worker.name}
                subtitle="Cloudflare Worker management"
                actions={
                    <div className="flex flex-wrap gap-2">

                        <Button
                            variant="outline"
                            onClick={goBack}
                        >
                            <ArrowLeft className="size-4" />
                            Workers
                        </Button>

                        <SyncWorkerButton {...args} />

                        <Button
                            variant="outline"
                            onClick={() => setEditOpen(true)}
                        >
                            <Pencil className="size-4" />
                            Edit
                        </Button>

                        <Button
                            variant="destructive"
                            onClick={() => setDeleteOpen(true)}
                        >
                            <Trash2 className="size-4" />
                            Delete
                        </Button>

                    </div>
                }
            />

            <Card>

                <CardContent className="flex flex-wrap items-center gap-4 p-5">

                    <div className="rounded-2xl bg-orange-500/10 p-5">
                        <Code2 className="size-10 text-orange-500" />
                    </div>

                    <div className="min-w-0 flex-1">

                        <h2 className="text-xl font-semibold">
                            {worker.name}
                        </h2>

                        <div className="mt-2 flex items-center gap-2">

                            <code className="break-all text-xs text-muted-foreground">
                                {worker.workerId}
                            </code>

                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-7"
                                aria-label="Copy Worker ID"
                                onClick={() =>
                                    copyToClipboard(
                                        worker.workerId,
                                        "Worker ID"
                                    )
                                }
                            >
                                <Copy className="size-3.5" />
                            </Button>

                        </div>

                        <p className="mt-2 text-xs text-muted-foreground">
                            Last synchronized: {formatDate(worker.syncedAt)}
                        </p>

                    </div>

                    <Badge variant="outline">
                        {worker.workerDeployedAt
                            ? "Deployment recorded"
                            : "No deployment recorded"
                        }
                    </Badge>

                </CardContent>

            </Card>

            <Tabs
                value={activeTab}
                onValueChange={setActiveTab}
                className="space-y-4"
            >

                <div className="overflow-x-auto">

                    <TabsList className="w-max">

                        <TabsTrigger value="overview">
                            Overview
                        </TabsTrigger>

                        <TabsTrigger value="source">
                            Source Code
                        </TabsTrigger>

                        <TabsTrigger value="bindings">
                            Variables & Bindings
                        </TabsTrigger>

                        <TabsTrigger value="secrets">
                            Secrets
                        </TabsTrigger>

                        <TabsTrigger value="versions">
                            Versions
                        </TabsTrigger>

                        <TabsTrigger value="deployments">
                            Deployments
                        </TabsTrigger>

                        <TabsTrigger value="domains">
                            Domains
                        </TabsTrigger>

                        <TabsTrigger value="triggers">
                            Triggers
                        </TabsTrigger>

                        <TabsTrigger value="settings">
                            Settings
                        </TabsTrigger>

                        <TabsTrigger value="raw">
                            Raw JSON
                        </TabsTrigger>

                    </TabsList>

                </div>

                <TabsContent value="overview">
                    <WorkerOverview worker={worker} />
                </TabsContent>

                <TabsContent value="source">

                    {activeTab === "source" && (

                        <WorkerSourceEditor
                            key={`${args.accountId}:${args.workerId}`}
                            {...args}
                            workerName={worker.name}
                            hasDeployment={
                                Boolean(worker.workerDeployedAt)
                            }
                            darkMode={
                                document.documentElement
                                    .classList.contains("dark")
                            }
                        />

                    )}

                </TabsContent>

                <TabsContent value="bindings">
                    {activeTab === "bindings" && (
                        <WorkerBindings {...args} />
                    )}
                </TabsContent>

                <TabsContent value="secrets">
                    {activeTab === "secrets" && (
                        <WorkerSecrets {...args} />
                    )}
                </TabsContent>

                <TabsContent value="versions">
                    {activeTab === "versions" && (
                        <WorkerVersions {...args} />
                    )}
                </TabsContent>

                <TabsContent value="deployments">
                    {activeTab === "deployments" && (
                        <WorkerDeployments {...args} />
                    )}
                </TabsContent>

                <TabsContent value="domains">
                    {activeTab === "domains" && (
                        <WorkerDomains worker={worker} />
                    )}
                </TabsContent>

                <TabsContent value="triggers">
                    {activeTab === "triggers" && (
                        <WorkerTriggers {...args} />
                    )}
                </TabsContent>

                <TabsContent value="settings">
                    {activeTab === "settings" && (
                        <WorkerSettings {...args} />
                    )}
                </TabsContent>

                <TabsContent value="raw">
                    {activeTab === "raw" && (
                        <WorkerRawDetails {...args} />
                    )}
                </TabsContent>

            </Tabs>

            <EditWorkerModal
                worker={worker}
                open={editOpen}
                onOpenChange={setEditOpen}
            />

            <DeleteWorkerModal
                worker={worker}
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                onDeleted={goBack}
            />

        </div>
    );
}