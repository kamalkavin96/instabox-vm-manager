import { useState } from "react";

import {
    useNavigate,
    useParams,
} from "react-router-dom";

import {
    ArrowLeft,
    RefreshCw,
    HardDrive,
    Pencil,
    Expand,
    Zap,
    DatabaseBackup,
    Trash2,
    Copy,
} from "lucide-react";

import { toast } from "sonner";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";

import { Input } from "@/components/ui/input";

import { Skeleton } from "@/components/ui/skeleton";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import {
    Tabs,
    TabsList,
    TabsTrigger,
    TabsContent,
} from "@/components/ui/tabs";

import {
    useGetOracleStorageResourceQuery,
    useSyncOracleStorageResourceMutation,
    useGetOracleVolumeBackupsQuery,
    useGetOracleVolumeAttachmentsQuery,
    useDetachOracleVolumeMutation,
} from "../api/oracleStorageApi";

import StorageStatusBadge from "../components/StorageStatusBadge";

import StorageManageModal, {
    type StorageManageAction,
} from "../components/StorageManageModal";

import {
    copyToClipboard,
    formatDate,
    getErrorMessage,
} from "../../tenancies/utils/tenancy.utils";

export default function OracleStorageDetailsPage() {

    const navigate = useNavigate();

    const {
        tenancyId = "",
        resourceId = "",
    } = useParams();

    const args = { tenancyId, resourceId };

    const [tab, setTab] = useState("overview");

    const [action, setAction] =
        useState<StorageManageAction | null>(null);

    const [attachmentCompartment, setAttachmentCompartment] =
        useState("");

    const {
        currentData: resource,
        isLoading,
        isError,
    } = useGetOracleStorageResourceQuery(args, {
        skip: !tenancyId || !resourceId,
    });

    const isVolume =

        resource?.resourceType === "BLOCK_VOLUME" ||

        resource?.resourceType === "BOOT_VOLUME";

    const attachmentScope =

        attachmentCompartment ||

        resource?.compartmentId ||

        "";

    const backupsQuery =
        useGetOracleVolumeBackupsQuery(args, {

            skip: !isVolume || tab !== "backups",

        });

    const attachmentsQuery =
        useGetOracleVolumeAttachmentsQuery({

            ...args,

            instanceCompartmentId: attachmentScope,

        }, {

            skip:
                !isVolume ||
                tab !== "attachments" ||
                !attachmentScope,

        });

    const [sync, syncState] =
        useSyncOracleStorageResourceMutation();

    const [detach, detachState] =
        useDetachOracleVolumeMutation();

    async function handleSync() {

        try {

            await sync(args).unwrap();

            toast.success("Storage synchronized");

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Synchronization failed"),
            );
        }
    }

    async function handleDetach(attachmentId: string) {

        if (!window.confirm(

            "Confirm the filesystem has been safely unmounted and applications are no longer using this volume.",

        )) return;

        try {

            await detach({

                ...args,

                attachmentId,

            }).unwrap();

            toast.success("Detach request accepted");

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Detach failed"),
            );
        }
    }

    if (isLoading) {

        return (

            <div className="space-y-4">

                <Skeleton className="h-16" />

                <Skeleton className="h-48" />

                <Skeleton className="h-72" />

            </div>
        );
    }

    if (isError || !resource) {

        return <p>Storage resource unavailable.</p>;
    }

    const available =
        resource.lifecycleState === "AVAILABLE";

    const busy =
        syncState.isLoading || detachState.isLoading;

    return (

        <div className="space-y-6">

            <AppPageHeader

                title={resource.displayName}

                subtitle={resource.resourceType.replaceAll("_", " ")}

                actions={

                    <div className="flex flex-wrap gap-2">

                        <Button

                            variant="outline"

                            onClick={() =>
                                navigate("/oracle/storage")
                            }

                        >

                            <ArrowLeft className="size-4" />

                            Back

                        </Button>

                        <Button

                            variant="outline"

                            disabled={busy}

                            onClick={() => void handleSync()}

                        >

                            <RefreshCw className={`size-4 ${
                                syncState.isLoading
                                    ? "animate-spin"
                                    : ""
                            }`} />

                            Sync

                        </Button>

                        {isVolume && (

                            <>

                                <Button

                                    variant="outline"

                                    disabled={!available || busy}

                                    onClick={() => setAction("rename")}

                                >

                                    <Pencil className="size-4" />

                                    Rename

                                </Button>

                                <Button

                                    variant="outline"

                                    disabled={!available || busy}

                                    onClick={() => setAction("resize")}

                                >

                                    <Expand className="size-4" />

                                    Resize

                                </Button>

                                <Button

                                    variant="outline"

                                    disabled={!available || busy}

                                    onClick={() => setAction("performance")}

                                >

                                    <Zap className="size-4" />

                                    Performance

                                </Button>

                                <Button

                                    variant="outline"

                                    disabled={!available || busy}

                                    onClick={() => setAction("backup")}

                                >

                                    <DatabaseBackup className="size-4" />

                                    Backup

                                </Button>

                            </>

                        )}

                        <Button

                            variant="destructive"

                            disabled={!available || busy}

                            onClick={() => setAction("delete")}

                        >

                            <Trash2 className="size-4" />

                            Delete

                        </Button>

                    </div>
                }

            />

            <Card>

                <CardContent className="flex items-center gap-5 p-6">

                    <div className="rounded-xl bg-primary/10 p-5">

                        <HardDrive className="size-10 text-primary" />

                    </div>

                    <div className="space-y-2">

                        <div className="flex flex-wrap items-center gap-3">

                            <h2 className="text-2xl font-semibold">

                                {resource.displayName}

                            </h2>

                            <StorageStatusBadge
                                status={resource.lifecycleState}
                            />

                        </div>

                        <p className="text-muted-foreground">

                            {resource.region} · {

                                resource.sizeInGBs == null

                                    ? "—"

                                    : `${resource.sizeInGBs} GB`

                            }

                        </p>

                    </div>

                </CardContent>

            </Card>

            <Tabs value={tab} onValueChange={setTab}>

                <TabsList>

                    <TabsTrigger value="overview">
                        Overview
                    </TabsTrigger>

                    {isVolume && (

                        <>

                            <TabsTrigger value="attachments">
                                Attachments
                            </TabsTrigger>

                            <TabsTrigger value="backups">
                                Backups
                            </TabsTrigger>

                        </>

                    )}

                    <TabsTrigger value="encryption">
                        Encryption
                    </TabsTrigger>

                    <TabsTrigger value="tags">
                        Tags
                    </TabsTrigger>

                    <TabsTrigger value="raw">
                        Raw JSON
                    </TabsTrigger>

                </TabsList>

                <TabsContent value="overview" className="mt-4">

                    <div className="grid gap-4 xl:grid-cols-2">

                        <Card>

                            <CardHeader>
                                <CardTitle>Resource Information</CardTitle>
                            </CardHeader>

                            <CardContent className="space-y-4">

                                <Field label="Name" value={resource.displayName} />

                                <Field label="OCID" value={resource.resourceId} />

                                <Field label="Tenancy" value={resource.tenancyId} />

                                <Field label="Compartment" value={resource.compartmentId} />

                                <Field label="Region" value={resource.region} />

                                <Field label="Availability Domain" value={resource.availabilityDomain} />

                            </CardContent>

                        </Card>

                        <Card>

                            <CardHeader>
                                <CardTitle>Storage Configuration</CardTitle>
                            </CardHeader>

                            <CardContent className="space-y-4">

                                <Field

                                    label="Capacity"

                                    value={
                                        resource.sizeInGBs == null
                                            ? "—"
                                            : `${resource.sizeInGBs} GB`
                                    }

                                />

                                <Field

                                    label="Performance"

                                    value={
                                        resource.vpusPerGB == null
                                            ? "—"
                                            : `${resource.vpusPerGB} VPU/GB`
                                    }

                                />

                                <Field label="Volume Group" value={resource.volumeGroupId} />

                                <Field label="Source Resource" value={resource.sourceResourceId} />

                                <Field label="Created" value={formatDate(resource.resourceCreatedAt)} />

                                <Field label="Last Sync" value={formatDate(resource.syncedAt)} />

                            </CardContent>

                        </Card>

                    </div>

                </TabsContent>

                <TabsContent value="attachments" className="mt-4">

                    <Card>

                        <CardHeader>
                            <CardTitle>Volume Attachments</CardTitle>
                        </CardHeader>

                        <CardContent className="space-y-4">

                            <Input

                                placeholder="Instance compartment OCID"

                                value={attachmentScope}

                                onChange={event =>
                                    setAttachmentCompartment(
                                        event.target.value,
                                    )
                                }

                            />

                            <p className="text-xs text-muted-foreground">

                                Results are scoped to the specified instance compartment.

                            </p>

                            {attachmentsQuery.isFetching ? (

                                <Skeleton className="h-24" />

                            ) : attachmentsQuery.isError ? (

                                <p className="text-destructive">

                                    Unable to load attachments.

                                </p>

                            ) : (

                                <>

                                    {attachmentsQuery.data?.length === 0 && (

                                        <p>No attachments found in this compartment.</p>

                                    )}

                                    {attachmentsQuery.data?.map(attachment => (

                                        <div

                                            key={attachment.id}

                                            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"

                                        >

                                            <div className="min-w-0 space-y-2">

                                                <p className="font-medium">

                                                    {attachment.displayName ?? "Volume Attachment"}

                                                </p>

                                                <Field

                                                    label="Instance"

                                                    value={attachment.instanceId}

                                                />

                                                <StorageStatusBadge

                                                    status={attachment.lifecycleState}

                                                />

                                            </div>

                                            {resource.resourceType === "BLOCK_VOLUME" && (

                                                <Button

                                                    variant="destructive"

                                                    disabled={
                                                        busy ||
                                                        attachment.lifecycleState !== "ATTACHED"
                                                    }

                                                    onClick={() =>
                                                        void handleDetach(attachment.id)
                                                    }

                                                >

                                                    Detach

                                                </Button>

                                            )}

                                        </div>

                                    ))}

                                </>

                            )}

                        </CardContent>

                    </Card>

                </TabsContent>

                <TabsContent value="backups" className="mt-4">

                    <Card>

                        <CardHeader>
                            <CardTitle>Volume Backups</CardTitle>
                        </CardHeader>

                        <CardContent className="space-y-3">

                            {backupsQuery.isFetching ? (

                                <Skeleton className="h-24" />

                            ) : backupsQuery.isError ? (

                                <p className="text-destructive">

                                    Unable to load backups.

                                </p>

                            ) : (

                                <>

                                    {backupsQuery.data?.length === 0 && (

                                        <p>No synchronized backups found.</p>

                                    )}

                                    {backupsQuery.data?.map(backup => (

                                        <div

                                            key={backup.resourceId}

                                            className="flex items-center justify-between gap-3 rounded-lg border p-4"

                                        >

                                            <div>

                                                <p className="font-medium">

                                                    {backup.displayName}

                                                </p>

                                                <StorageStatusBadge
                                                    status={backup.lifecycleState}
                                                />

                                            </div>

                                            <Button

                                                variant="outline"

                                                onClick={() => navigate(

                                                    `/oracle/storage/${encodeURIComponent(backup.tenancyId)}/${encodeURIComponent(backup.resourceId)}`,

                                                )}

                                            >

                                                Manage Backup

                                            </Button>

                                        </div>

                                    ))}

                                </>

                            )}

                        </CardContent>

                    </Card>

                </TabsContent>

                <TabsContent value="encryption" className="mt-4">

                    <Card>

                        <CardHeader>
                            <CardTitle>Encryption</CardTitle>
                        </CardHeader>

                        <CardContent>

                            <Field

                                label="Customer-managed KMS Key"

                                value={
                                    resource.kmsKeyId ??
                                    "No customer-managed key recorded"
                                }

                            />

                        </CardContent>

                    </Card>

                </TabsContent>

                <TabsContent value="tags" className="mt-4">

                    <pre className="overflow-auto rounded-lg bg-muted p-5 text-xs">

                        {JSON.stringify({

                            freeformTags: resource.freeformTags,

                            definedTags: resource.definedTags,

                        }, null, 2)}

                    </pre>

                </TabsContent>

                <TabsContent value="raw" className="mt-4">

                    <pre className="max-h-[600px] overflow-auto rounded-lg bg-muted p-5 text-xs">

                        {JSON.stringify(resource, null, 2)}

                    </pre>

                </TabsContent>

            </Tabs>

            <StorageManageModal

                resource={resource}

                action={action}

                onClose={() => setAction(null)}

                onDeleted={() => navigate("/oracle/storage")}

            />

        </div>
    );
}

function Field({

    label,

    value,

}: {

    label: string;

    value?: string | null;

}) {

    return (

        <div className="space-y-1">

            <p className="text-xs text-muted-foreground">

                {label}

            </p>

            <div className="flex items-center gap-2">

                <p className="min-w-0 flex-1 break-all text-sm font-medium">

                    {value || "—"}

                </p>

                {value && (

                    <Button

                        variant="ghost"

                        size="icon"

                        className="size-7"

                        onClick={() =>
                            void copyToClipboard(value, label)
                        }

                    >

                        <Copy className="size-3.5" />

                    </Button>

                )}

            </div>

        </div>
    );
}