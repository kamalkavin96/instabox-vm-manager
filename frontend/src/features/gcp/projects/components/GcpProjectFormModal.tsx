import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import {
    useGetGcpAccountsQuery,
} from "../../organizations/api/gcpOrganizationApi";

import {
    useCreateGcpProjectMutation,
    useUpdateGcpProjectMutation,
    useLazyGetGcpProjectOperationQuery,
    useSyncGcpProjectMutation,
    useSyncGcpAccountProjectsMutation,
} from "../api/gcpProjectApi";

import {
    waitForGcpOperation,
} from "../utils/waitForGcpOperation";

import type {
    GcpProject,
} from "../types/gcpProject.types";

interface Props {

    open: boolean;

    accountId?: number;

    project?: GcpProject;

    onClose: () => void;
}

export default function GcpProjectFormModal({

    open,

    accountId,

    project,

    onClose,

}: Props) {

    const { data: accounts = [] } =
        useGetGcpAccountsQuery();

    const [selectedAccount, setSelectedAccount] =
        useState("");

    const [projectId, setProjectId] =
        useState("");

    const [displayName, setDisplayName] =
        useState("");

    const [parent, setParent] =
        useState("");

    const [labels, setLabels] =
        useState("{}");

    const [loading, setLoading] =
        useState(false);

    const [operationName, setOperationName] =
        useState("");

    const [createProject] =
        useCreateGcpProjectMutation();

    const [updateProject] =
        useUpdateGcpProjectMutation();

    const [getOperation] =
        useLazyGetGcpProjectOperationQuery();

    const [syncProject] =
        useSyncGcpProjectMutation();

    const [syncAccount] =
        useSyncGcpAccountProjectsMutation();

    const isEdit = Boolean(project);

    useEffect(() => {

        if (!open) return;

        setSelectedAccount(
            String(project?.accountId ?? accountId ?? "")
        );

        setProjectId(project?.projectId ?? "");

        setDisplayName(project?.displayName ?? "");

        setParent(project?.parent ?? "");

        setLabels(
            JSON.stringify(
                project?.labels ?? {},
                null,
                2
            )
        );

        setOperationName("");

    }, [open, accountId, project]);

    const save = async () => {

        if (loading || operationName) return;

        const id = Number(selectedAccount);

        if (!Number.isSafeInteger(id) || id <= 0) {

            toast.error("Select a GCP account");
            return;
        }

        if (
            displayName.trim().length < 4 ||
            displayName.trim().length > 30
        ) {

            toast.error(
                "Display name must contain 4–30 characters"
            );

            return;
        }

        if (
            !isEdit &&
            !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(
                projectId
            )
        ) {

            toast.error("Invalid project ID");
            return;
        }

        if (
            parent.trim() &&
            !/^(organizations|folders)\/\d+$/.test(
                parent.trim()
            )
        ) {

            toast.error("Invalid project parent");
            return;
        }

        let parsedLabels: Record<string, string>;

        try {

            const parsed = JSON.parse(labels || "{}");

            if (
                !parsed ||
                typeof parsed !== "object" ||
                Array.isArray(parsed) ||
                Object.values(parsed).some(
                    (value) => typeof value !== "string"
                )
            ) {

                throw new Error();
            }

            parsedLabels = parsed;

        } catch {

            toast.error(
                "Labels must be a JSON object with string values"
            );

            return;
        }

        setLoading(true);

        try {

            const operation = project

                ? await updateProject({

                    accountId: id,

                    projectNumber: project.projectNumber,

                    body: {

                        displayName: displayName.trim(),

                        labels: parsedLabels,

                        etag: project.etag ?? undefined,
                    },

                }).unwrap()

                : await createProject({

                    accountId: id,

                    body: {

                        projectId,

                        displayName: displayName.trim(),

                        parent: parent.trim() || undefined,

                        labels: parsedLabels,
                    },

                }).unwrap();

            setOperationName(operation.name || "");

            const completed = await waitForGcpOperation(

                operation,

                (name) => getOperation({

                    accountId: id,

                    operationName: name,

                }).unwrap()

            );

            toast.success(
                isEdit
                    ? "Project updated"
                    : "Project created"
            );

            try {

                const resourceName =
                    completed.response?.name;

                const number = project?.projectNumber ??
                    (
                        typeof resourceName === "string" &&
                        /^projects\/\d+$/.test(resourceName)

                            ? resourceName.split("/")[1]

                            : undefined
                    );

                if (number) {

                    await syncProject({

                        accountId: id,

                        projectNumber: number,

                    }).unwrap();

                } else {

                    await syncAccount(id).unwrap();
                }

            } catch {

                toast.warning(
                    "Cloud operation completed. Local sync is pending."
                );
            }

            onClose();

        } catch (error) {

            toast.error(

                error instanceof Error

                    ? error.message

                    : "Project operation failed. Check its status before retrying."
            );

        } finally {

            setLoading(false);
        }
    };

    return (

        <Dialog
            open={open}
            onOpenChange={(value) => {

                if (!value && !loading) onClose();
            }}
        >

            <DialogContent
                className="gap-0 overflow-hidden p-0 sm:max-w-[650px]"
                style={{
                    height: "min(650px, 85dvh)",
                    maxHeight: "85dvh",
                    display: "block",
                }}
                onInteractOutside={(event) =>
                    event.preventDefault()
                }
                onEscapeKeyDown={(event) => {

                    if (loading) event.preventDefault();
                }}
            >

                <div
                    className="grid h-full min-h-0 min-w-0"
                    style={{
                        gridTemplateRows:
                            "auto minmax(0, 1fr) auto",
                        gridTemplateColumns:
                            "minmax(0, 1fr)",
                    }}
                >

                    <DialogHeader className="border-b px-6 py-4 pr-12 text-left">

                        <DialogTitle>

                            {isEdit
                                ? "Update GCP Project"
                                : "Create GCP Project"}

                        </DialogTitle>

                        <DialogDescription>

                            Configure Google Cloud project information.

                        </DialogDescription>

                    </DialogHeader>

                    <div className="min-h-0 min-w-0 space-y-5 overflow-y-auto overflow-x-hidden px-6 py-5">

                        <div className="space-y-2">

                            <Label htmlFor="project-account">

                                GCP Account

                            </Label>

                            <select
                                id="project-account"
                                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                                value={selectedAccount}
                                disabled={
                                    loading ||
                                    isEdit ||
                                    accountId !== undefined
                                }
                                onChange={(event) =>
                                    setSelectedAccount(
                                        event.target.value
                                    )
                                }
                            >

                                <option value="">

                                    Select Account

                                </option>

                                {accounts.map((account) => (

                                    <option
                                        key={account.id}
                                        value={account.id}
                                    >

                                        {account.accountName}

                                    </option>

                                ))}

                            </select>

                        </div>

                        <div className="space-y-2">

                            <Label htmlFor="project-id">

                                Project ID

                            </Label>

                            <Input
                                id="project-id"
                                value={projectId}
                                disabled={loading || isEdit}
                                maxLength={30}
                                placeholder="my-cloud-project"
                                onChange={(event) =>
                                    setProjectId(event.target.value)
                                }
                            />

                            <p className="text-xs text-muted-foreground">

                                Globally unique and immutable after creation.

                            </p>

                        </div>

                        <div className="space-y-2">

                            <Label htmlFor="project-name">

                                Display Name

                            </Label>

                            <Input
                                id="project-name"
                                value={displayName}
                                disabled={loading}
                                maxLength={30}
                                placeholder="My Cloud Project"
                                onChange={(event) =>
                                    setDisplayName(event.target.value)
                                }
                            />

                        </div>

                        <div className="space-y-2">

                            <Label htmlFor="project-parent">

                                Parent Resource

                            </Label>

                            <Input
                                id="project-parent"
                                value={parent}
                                disabled={loading || isEdit}
                                placeholder="organizations/123456789"
                                onChange={(event) =>
                                    setParent(event.target.value)
                                }
                            />

                            <p className="text-xs text-muted-foreground">

                                Optional. Leave empty for no explicitly selected parent.

                            </p>

                        </div>

                        <div className="space-y-2">

                            <Label htmlFor="project-labels">

                                Labels (JSON)

                            </Label>

                            <Textarea
                                id="project-labels"
                                value={labels}
                                disabled={loading}
                                className="resize-none font-mono text-xs"
                                style={{
                                    height: 120,
                                    minHeight: 120,
                                    maxHeight: 120,
                                    fieldSizing: "fixed",
                                    overflow: "auto",
                                }}
                                onChange={(event) =>
                                    setLabels(event.target.value)
                                }
                            />

                        </div>

                        {operationName && (

                            <div className="min-w-0 rounded-md border bg-muted/30 p-3">

                                <p className="text-xs font-medium">

                                    Submitted operation

                                </p>

                                <p className="break-all font-mono text-xs">

                                    {operationName}

                                </p>

                            </div>

                        )}

                    </div>

                    <div className="flex flex-wrap justify-end gap-2 border-t bg-background px-6 py-4">

                        <Button
                            type="button"
                            variant="outline"
                            disabled={loading}
                            onClick={onClose}
                        >

                            {operationName ? "Close" : "Cancel"}

                        </Button>

                        <Button
                            type="button"
                            disabled={
                                loading ||
                                Boolean(operationName)
                            }
                            onClick={save}
                        >

                            {loading && (

                                <Loader2 className="mr-2 size-4 animate-spin" />

                            )}

                            {loading

                                ? "Processing..."

                                : isEdit

                                    ? "Update Project"

                                    : "Create Project"}

                        </Button>

                    </div>

                </div>

            </DialogContent>

        </Dialog>
    );
}