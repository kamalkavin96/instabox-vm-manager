import { useState } from "react";

import {
    ArrowLeft,
    FolderKanban,
    RefreshCw,
    Pencil,
    Trash2,
    RotateCcw,
    Loader2,
    Server,
    Database,
    HardDrive,
    Network,
    Container,
    Cloud,
    Settings,
    ShieldCheck,
} from "lucide-react";

import {
    useNavigate,
    useParams,
} from "react-router-dom";

import { toast } from "sonner";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";

import {
    useGetGcpProjectQuery,
    useGetGcpProjectDetailsQuery,
    useGetGcpProjectIamPolicyQuery,
    useSyncGcpProjectMutation,
    useDeleteGcpProjectMutation,
    useUndeleteGcpProjectMutation,
    useMoveGcpProjectMutation,
    useTestGcpProjectPermissionsMutation,
    useLazyGetGcpProjectOperationQuery,
} from "../api/gcpProjectApi";

import {
    waitForGcpOperation,
} from "../utils/waitForGcpOperation";

import GcpProjectFormModal from "../components/GcpProjectFormModal";

import type {
    GcpOperation,
} from "../types/gcpProject.types";

export default function GcpProjectDetailsPage() {

    const navigate = useNavigate();

    const params = useParams<{
        accountId: string;
        projectNumber: string;
    }>();

    const accountId = Number(params.accountId);

    const projectNumber =
        params.projectNumber || "";

    const valid =
        Number.isSafeInteger(accountId) &&
        accountId > 0 &&
        /^\d+$/.test(projectNumber);

    const args = {
        accountId,
        projectNumber,
    };

    const [tab, setTab] = useState("overview");

    const [editOpen, setEditOpen] = useState(false);

    const [deleteOpen, setDeleteOpen] = useState(false);

    const [confirmation, setConfirmation] = useState("");

    const [destinationParent, setDestinationParent] =
        useState("");

    const [busy, setBusy] = useState(false);

    const [operationName, setOperationName] =
        useState("");

    const [operationResult, setOperationResult] =
        useState<GcpOperation | null>(null);

    const [permissions, setPermissions] = useState(
        "resourcemanager.projects.get\n" +
        "resourcemanager.projects.update\n" +
        "resourcemanager.projects.getIamPolicy"
    );

    const {

        data: project,

        isLoading,

        isError,

    } = useGetGcpProjectQuery(args, {
        skip: !valid,
    });

    const raw = useGetGcpProjectDetailsQuery(args, {

        skip: !valid || tab !== "raw",
    });

    const iam = useGetGcpProjectIamPolicyQuery(args, {

        skip: !valid || tab !== "iam",
    });

    const [syncProject, syncState] =
        useSyncGcpProjectMutation();

    const [deleteProject] =
        useDeleteGcpProjectMutation();

    const [undeleteProject] =
        useUndeleteGcpProjectMutation();

    const [moveProject] =
        useMoveGcpProjectMutation();

    const [testPermissions, permissionState] =
        useTestGcpProjectPermissionsMutation();

    const [getOperation] =
        useLazyGetGcpProjectOperationQuery();

    const handleSync = async () => {

        try {

            await syncProject(args).unwrap();

            toast.success("Project synchronized");

        } catch {

            toast.error("Project synchronization failed");
        }
    };

    const executeOperation = async (

        execute: () => Promise<GcpOperation>,

    ) => {

        if (busy || operationName) return;

        setBusy(true);
        setOperationResult(null);

        try {

            const operation = await execute();

            setOperationName(operation.name || "");

            setDeleteOpen(false);
            setConfirmation("");

            const completed = await waitForGcpOperation(

                operation,

                (name) => getOperation({

                    accountId,

                    operationName: name,

                }).unwrap()

            );

            setOperationResult(completed);
            setOperationName("");

            toast.success("Google Cloud operation completed");

            await handleSync();

        } catch (error) {

            toast.error(

                error instanceof Error

                    ? error.message

                    : "Operation failed. Check its status before retrying."
            );

        } finally {

            setBusy(false);
        }
    };

    const checkOperation = async () => {

        if (!operationName.trim()) return;

        setBusy(true);

        try {

            const operation = await getOperation({

                accountId,

                operationName: operationName.trim(),

            }).unwrap();

            setOperationResult(operation);

            if (operation.done) {

                setOperationName("");

                if (operation.error) {

                    toast.error(operation.error.message);

                } else {

                    toast.success("Operation completed");

                    await handleSync();
                }
            }

        } catch {

            toast.error("Unable to retrieve operation status");

        } finally {

            setBusy(false);
        }
    };

    const resources = [

        {
            title: "Compute Instances",
            icon: Server,
        },

        {
            title: "Block Storage",
            icon: HardDrive,
        },

        {
            title: "Object Storage",
            icon: Database,
        },

        {
            title: "Cloud SQL",
            icon: Database,
        },

        {
            title: "VPC Networks",
            icon: Network,
        },

        {
            title: "Kubernetes",
            icon: Container,
        },

        {
            title: "Cloud Run",
            icon: Cloud,
        },

        {
            title: "Enabled APIs",
            icon: Settings,
        },

        {
            title: "IAM Management",
            icon: ShieldCheck,
        },

    ];

    if (!valid) {

        return <p>Invalid project identifier.</p>;
    }

    if (isLoading) {

        return (

            <div className="flex justify-center p-12">

                <Loader2 className="size-6 animate-spin" />

            </div>
        );
    }

    if (isError || !project) {

        return (

            <div className="space-y-4 p-6">

                <p>Unable to load project.</p>

                <Button
                    variant="outline"
                    onClick={() => navigate("/gcp/projects")}
                >

                    Back to Projects

                </Button>

            </div>
        );
    }

    const mutationDisabled =
        busy || Boolean(operationName);

    return (

        <div className="space-y-6">

            <AppPageHeader
                title={
                    project.displayName ||
                    project.projectId
                }
                subtitle={project.projectId}
                icon={<FolderKanban className="size-5" />}
                actions={

                    <div className="flex flex-wrap gap-2">

                        <Button
                            variant="outline"
                            size="icon"
                            onClick={() =>
                                navigate("/gcp/projects")
                            }
                        >

                            <ArrowLeft className="size-4" />

                        </Button>

                        <Button
                            variant="outline"
                            disabled={
                                syncState.isLoading || busy
                            }
                            onClick={handleSync}
                        >

                            <RefreshCw
                                className={`mr-2 size-4 ${syncState.isLoading
                                        ? "animate-spin"
                                        : ""
                                    }`}
                            />

                            Sync

                        </Button>

                        {project.state === "ACTIVE" && (

                            <>

                                <Button
                                    variant="outline"
                                    disabled={mutationDisabled}
                                    onClick={() => setEditOpen(true)}
                                >

                                    <Pencil className="mr-2 size-4" />

                                    Edit

                                </Button>

                                <Button
                                    variant="destructive"
                                    disabled={mutationDisabled}
                                    onClick={() => {

                                        setConfirmation("");

                                        setDeleteOpen(true);
                                    }}
                                >

                                    <Trash2 className="mr-2 size-4" />

                                    Delete

                                </Button>

                            </>

                        )}

                        {project.state === "DELETE_REQUESTED" && (

                            <Button
                                disabled={mutationDisabled}
                                onClick={() =>
                                    executeOperation(
                                        () => undeleteProject(args).unwrap()
                                    )
                                }
                            >

                                <RotateCcw className="mr-2 size-4" />

                                Restore

                            </Button>

                        )}

                    </div>
                }
            />

            <Tabs
                value={tab}
                onValueChange={setTab}
            >

                <TabsList className="h-auto flex-wrap">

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

                    <TabsTrigger value="operations">

                        Operations

                    </TabsTrigger>

                    <TabsTrigger value="raw">

                        Raw JSON

                    </TabsTrigger>

                </TabsList>

                <TabsContent
                    value="overview"
                    className="space-y-5"
                >

                    <div className="grid grid-cols-1 gap-5 rounded-lg border bg-card p-5 md:grid-cols-2">

                        {Object.entries({

                            "Project ID": project.projectId,

                            "Project Number": project.projectNumber,

                            "Resource Name": project.resourceName,

                            "Parent": project.parent || "Standalone",

                            "State": project.state,

                            "Created At": project.projectCreatedAt,

                            "Updated At": project.projectUpdatedAt,

                            "Last Sync": project.syncedAt,

                        }).map(([label, value]) => (

                            <div
                                key={label}
                                className="min-w-0"
                            >

                                <p className="text-xs text-muted-foreground">

                                    {label}

                                </p>

                                <p className="mt-1 break-all text-sm font-medium">

                                    {value || "—"}

                                </p>

                            </div>

                        ))}

                    </div>

                    <div className="space-y-3 rounded-lg border p-5">

                        <h3 className="font-semibold">

                            Project Labels

                        </h3>

                        <div className="flex flex-wrap gap-2">

                            {Object.entries(project.labels || {})
                                .map(([key, value]) => (

                                    <Badge
                                        key={key}
                                        variant="secondary"
                                    >

                                        {key}: {value}

                                    </Badge>

                                ))}

                            {Object.keys(project.labels || {}).length === 0 && (

                                <p className="text-sm text-muted-foreground">

                                    No labels configured.

                                </p>

                            )}

                        </div>

                    </div>

                    <div className="space-y-3 rounded-lg border p-5">

                        <h3 className="font-semibold">

                            Move Project

                        </h3>

                        <p className="text-sm text-muted-foreground">

                            Moving a project can change inherited IAM permissions
                            and organization policies.

                        </p>

                        <Input
                            value={destinationParent}
                            placeholder="folders/123456789"
                            disabled={mutationDisabled}
                            onChange={(event) =>
                                setDestinationParent(event.target.value)
                            }
                        />

                        <Button
                            variant="outline"
                            disabled={
                                mutationDisabled ||
                                project.state !== "ACTIVE" ||
                                !/^(organizations|folders)\/\d+$/.test(
                                    destinationParent
                                )
                            }
                            onClick={() => {

                                if (!window.confirm(
                                    `Move ${project.projectId} to ${destinationParent}?`
                                )) return;

                                void executeOperation(
                                    () => moveProject({

                                        ...args,

                                        destinationParent,

                                    }).unwrap()
                                );
                            }}
                        >

                            Move Project

                        </Button>

                    </div>

                </TabsContent>

                <TabsContent value="resources">

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">

                        {resources.map((resource) => {

                            const Icon = resource.icon;

                            return (

                                <div
                                    key={resource.title}
                                    className="space-y-4 rounded-lg border bg-card p-5"
                                >

                                    <Icon className="size-6 text-blue-600" />

                                    <h3 className="font-semibold">

                                        {resource.title}

                                    </h3>

                                    <Badge variant="secondary">

                                        Coming Soon

                                    </Badge>

                                </div>

                            );
                        })}

                    </div>

                </TabsContent>

                <TabsContent value="iam">

                    <div className="rounded-lg border p-4">

                        {iam.isFetching

                            ? "Loading IAM policy..."

                            : iam.isError

                                ? "Unable to retrieve IAM policy."

                                : (

                                    <pre className="max-h-[600px] overflow-auto text-xs">

                                        {JSON.stringify(iam.data, null, 2)}

                                    </pre>

                                )}

                    </div>

                </TabsContent>

                <TabsContent
                    value="permissions"
                    className="space-y-4"
                >

                    <Textarea
                        value={permissions}
                        className="min-h-40 font-mono text-xs"
                        onChange={(event) =>
                            setPermissions(event.target.value)
                        }
                    />

                    <Button
                        disabled={
                            permissionState.isLoading ||
                            !permissions.trim()
                        }
                        onClick={async () => {

                            const values = permissions
                                .split(/[\n,]+/)
                                .map((value) => value.trim())
                                .filter(Boolean);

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

                            } catch {

                                toast.error("Permission test failed");
                            }
                        }}
                    >

                        Test Permissions

                    </Button>

                    {permissionState.data && (

                        <pre className="overflow-auto rounded-lg border p-4 text-xs">

                            {JSON.stringify(
                                permissionState.data,
                                null,
                                2
                            )}

                        </pre>

                    )}

                </TabsContent>

                <TabsContent
                    value="operations"
                    className="space-y-4"
                >

                    <Input
                        value={operationName}
                        disabled={busy}
                        placeholder="operations/..."
                        onChange={(event) =>
                            setOperationName(event.target.value)
                        }
                    />

                    <Button
                        disabled={busy || !operationName.trim()}
                        onClick={checkOperation}
                    >

                        Check Operation Status

                    </Button>

                    {operationResult && (

                        <pre className="max-h-[500px] overflow-auto rounded-lg border p-4 text-xs">

                            {JSON.stringify(
                                operationResult,
                                null,
                                2
                            )}

                        </pre>

                    )}

                </TabsContent>

                <TabsContent value="raw">

                    <div className="rounded-lg border p-4">

                        {raw.isFetching

                            ? "Loading project details..."

                            : raw.isError

                                ? "Unable to retrieve live details."

                                : (

                                    <pre className="max-h-[600px] overflow-auto text-xs">

                                        {JSON.stringify(
                                            raw.data,
                                            null,
                                            2
                                        )}

                                    </pre>

                                )}

                    </div>

                </TabsContent>

            </Tabs>

            <GcpProjectFormModal
                open={editOpen}
                project={project}
                onClose={() => setEditOpen(false)}
            />

            <Dialog
                open={deleteOpen}
                onOpenChange={(value) => {

                    if (!busy) setDeleteOpen(value);
                }}
            >

                <DialogContent className="sm:max-w-md">

                    <DialogHeader>

                        <DialogTitle>

                            Delete Google Cloud Project

                        </DialogTitle>

                        <DialogDescription>

                            This requests deletion of the actual cloud
                            project and may affect all resources inside it.
                            Enter the project ID to confirm.

                        </DialogDescription>

                    </DialogHeader>

                    <div className="space-y-3">

                        <p className="break-all font-mono text-sm">

                            {project.projectId}

                        </p>

                        <Input
                            value={confirmation}
                            disabled={busy}
                            placeholder="Enter project ID"
                            onChange={(event) =>
                                setConfirmation(event.target.value)
                            }
                        />

                    </div>

                    <div className="flex justify-end gap-2">

                        <Button
                            variant="outline"
                            disabled={busy}
                            onClick={() => setDeleteOpen(false)}
                        >

                            Cancel

                        </Button>

                        <Button
                            variant="destructive"
                            disabled={
                                mutationDisabled ||
                                confirmation !== project.projectId
                            }
                            onClick={() =>
                                executeOperation(
                                    () => deleteProject({

                                        ...args,

                                        confirmation,

                                    }).unwrap()
                                )
                            }
                        >

                            {busy
                                ? "Processing..."
                                : "Delete Project"}

                        </Button>

                    </div>

                </DialogContent>

            </Dialog>

        </div>
    );
}