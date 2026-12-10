import { useState } from "react";

import {
    KeyRound,
    FolderOpen,
    Eye,
    EyeOff,
    Plus,
    Trash2,
    Loader2,
    AlertTriangle,
    RefreshCw,
    ShieldCheck,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import AppCopyButton from "@/components/common/AppCopyButton";

import {
    useWorkspaceConnectionQuery,
    useCreateWorkspaceConnectionMutation,
    useDeleteWorkspaceConnectionMutation,
    type ConnectionKind,
} from "../../services/machineWorkspaceApi";

import {
    Panel,
    Modal,
    Failure,
} from "./WorkspaceShared";

interface Props {
    machineId: string;
    kind: ConnectionKind;
    machineName?: string | null;
}

export default function MachineConnectionCard({
    machineId,
    kind,
    machineName,
}: Readonly<Props>) {

    const query = useWorkspaceConnectionQuery({
        id: machineId,
        kind,
    });

    const [createConnection, { isLoading: creating }] =
        useCreateWorkspaceConnectionMutation();

    const [deleteConnection, { isLoading: deleting }] =
        useDeleteWorkspaceConnectionMutation();

    const [createOpen, setCreateOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [reveal, setReveal] = useState(false);

    const busy = creating || deleting;

    const config = query.data;

    const notConfigured =
        query.isError &&
        query.error &&
        "status" in query.error &&
        query.error.status === 404;

    const hasError = query.isError && !notConfigured;

    const Icon = kind === "ssh" ? KeyRound : FolderOpen;

    const connectionType = kind.toUpperCase();

    const tokenName =
        `${machineName || machineId}-${kind}-cloud-manager`;

    const command = config
        ? `${kind} ${kind === "ssh" ? "-p" : "-P"} ${config.port} ${reveal ? config.username : "***"}@${config.host}`
        : "";

    // ###################################################
    // Create Connection
    // ###################################################

    const handleCreate = async () => {

        if (busy) return;

        try {

            await createConnection({
                id: machineId,
                kind,
            }).unwrap();

            setCreateOpen(false);
            setReveal(false);

            await query.refetch();

            toast.success(
                `${connectionType} token created successfully`
            );

        } catch {

            toast.error(
                `Failed to create ${connectionType} token`
            );

        }
    };

    // ###################################################
    // Delete Connection
    // ###################################################

    const handleDelete = async () => {

        if (busy) return;

        try {

            await deleteConnection({
                id: machineId,
                kind,
            }).unwrap();

            setDeleteOpen(false);
            setReveal(false);

            await query.refetch();

            toast.success(
                `${connectionType} configuration removed successfully`
            );

        } catch {

            toast.error(
                `Failed to revoke ${connectionType} token`
            );

        }
    };

    return (
        <>
            <Panel
                title={`${connectionType} Connection`}
                actions={
                    <div className="flex items-center gap-1.5">

                        <Button
                            size="icon"
                            variant="ghost"
                            className="size-8"
                            disabled={busy || query.isFetching}
                            aria-label="Refresh configuration"
                            onClick={() => {
                                setReveal(false);
                                void query.refetch();
                            }}
                        >
                            <RefreshCw
                                className={`size-3.5 ${query.isFetching
                                        ? "animate-spin"
                                        : ""
                                    }`}
                            />
                        </Button>

                        {config && !notConfigured ? (

                            <Button
                                size="sm"
                                variant="outline"
                                className="
                                    border-destructive/30
                                    text-destructive
                                    hover:bg-destructive/10
                                    hover:text-destructive
                                "
                                disabled={busy || query.isFetching || hasError}
                                onClick={() => setDeleteOpen(true)}
                            >
                                <Trash2 className="size-3.5" />
                                Revoke Token
                            </Button>

                        ) : (

                            <Button
                                size="sm"
                                variant="outline"
                                disabled={
                                    busy ||
                                    query.isFetching ||
                                    hasError
                                }
                                onClick={() => setCreateOpen(true)}
                            >
                                <Plus className="size-3.5 text-primary" />
                                Create Token
                            </Button>

                        )}

                    </div>
                }
            >

                {hasError ? (

                    <Failure
                        retry={() => void query.refetch()}
                    />

                ) : query.isLoading ? (

                    <div className="
                        flex min-h-32 items-center
                        justify-center gap-2
                    ">
                        <Loader2 className="
                            size-4 animate-spin
                            text-muted-foreground
                        " />

                        <p className="text-xs text-muted-foreground">
                            Loading configuration...
                        </p>
                    </div>

                ) : config && !notConfigured ? (

                    <div className="space-y-3">

                        {/* Connection Status */}

                        <div className="flex items-center gap-2">

                            <div className="
                                flex size-8 items-center justify-center
                                rounded-md bg-blue-50 text-blue-600
                                dark:bg-blue-950/50 dark:text-blue-400
                            ">
                                <Icon className="size-4" />
                            </div>

                            <span className="
                                inline-flex items-center gap-1.5
                                text-xs font-medium
                                text-emerald-600 dark:text-emerald-400
                            ">
                                <span className="size-2 rounded-full bg-current" />
                                Configured
                            </span>

                        </div>

                        {/* Connection Details */}

                        <dl className="grid grid-cols-2 gap-3 text-xs">

                            <dt className="text-muted-foreground">
                                Host
                            </dt>

                            <dd className="break-all font-medium">
                                {config.host}
                            </dd>

                            <dt className="text-muted-foreground">
                                Port
                            </dt>

                            <dd className="font-mono">
                                {config.port}
                            </dd>

                            <dt className="text-muted-foreground">
                                Username / Token
                            </dt>

                            <dd className="flex min-w-0 items-center gap-1">

                                <span className="break-all font-mono">
                                    {reveal
                                        ? config.username
                                        : "************"}
                                </span>

                                <Button
                                    size="icon"
                                    variant="ghost"
                                    className="size-6 shrink-0"
                                    aria-label={
                                        reveal
                                            ? "Hide token"
                                            : "Show token"
                                    }
                                    onClick={() =>
                                        setReveal((previous) => !previous)
                                    }
                                >
                                    {reveal
                                        ? <EyeOff className="size-3.5" />
                                        : <Eye className="size-3.5" />}
                                </Button>

                                {reveal && (
                                    <AppCopyButton
                                        value={config.username}
                                        label={`${connectionType} username`}
                                    />
                                )}

                            </dd>

                            <dt className="text-muted-foreground">
                                Secret Key
                            </dt>

                            <dd>
                                {config.hasSecretKey
                                    ? "Configured"
                                    : "Not configured"}
                            </dd>

                            <dt className="text-muted-foreground">
                                Createdd At
                            </dt>

                            <dd className="font-mono">
                                {config.createdAt
                                    ? new Date(config.createdAt).toLocaleString("en-IN", {
                                        timeZone: "Asia/Kolkata",
                                        day: "2-digit",
                                        month: "short",
                                        year: "numeric",
                                        hour: "2-digit",
                                        minute: "2-digit",
                                        second: "2-digit",
                                        hour12: true
                                    })
                                    : "-"}
                            </dd>
                            

                        </dl>

                        {/* Connection Command */}

                        <div className="
                            flex items-center gap-2 rounded-md
                            border bg-muted/30 p-2
                        ">

                            <code className="
                                min-w-0 flex-1
                                break-all text-xs
                            ">
                                {command}
                            </code>

                            {reveal && (
                                <AppCopyButton
                                    value={command}
                                    label="Connection command"
                                />
                            )}

                        </div>

                    </div>

                ) : (

                    <div className="
                        flex min-h-36 flex-col items-center
                        justify-center gap-2 text-center
                    ">

                        <div className="
                            flex size-10 items-center justify-center
                            rounded-lg bg-muted
                        ">
                            <Icon className="size-5 text-muted-foreground" />
                        </div>

                        <p className="text-sm font-medium">
                            Not configured
                        </p>

                        <p className="
                            max-w-64 text-xs text-muted-foreground
                        ">
                            Create a managed {connectionType} token
                            to connect to this machine.
                        </p>

                    </div>

                )}

            </Panel>

            {/* Create Token Confirmation */}

            <Modal
                title={`Create ${connectionType} Token`}
                open={createOpen}
                onClose={() => {
                    if (!creating) setCreateOpen(false);
                }}
            >

                <div className="space-y-4">

                    <div className="
                        flex items-start gap-3 rounded-md
                        border bg-muted/30 p-3
                    ">

                        <ShieldCheck className="
                            size-5 shrink-0 text-primary
                        " />

                        <div>

                            <p className="text-sm font-semibold">
                                Automatic token configuration
                            </p>

                            <p className="
                                mt-1 text-xs text-muted-foreground
                            ">
                                A new {connectionType} token will be
                                generated through Instabox and saved
                                automatically in Cloud Manager.
                            </p>

                        </div>

                    </div>

                    <div className="space-y-1.5">

                        <p className="text-xs text-muted-foreground">
                            Expected Token Name
                        </p>

                        <div className="
                            rounded-md border bg-muted/30 p-2
                        ">
                            <code className="break-all text-xs">
                                {tokenName}
                            </code>
                        </div>

                    </div>

                    <div className="flex justify-end gap-2">

                        <Button
                            variant="outline"
                            disabled={creating}
                            onClick={() => setCreateOpen(false)}
                        >
                            Cancel
                        </Button>

                        <Button
                            disabled={busy}
                            onClick={() => void handleCreate()}
                        >

                            {creating ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : (
                                <Plus className="size-4" />
                            )}

                            {creating
                                ? "Creating..."
                                : "Create Token"}

                        </Button>

                    </div>

                </div>

            </Modal>

            {/* Revoke Token Confirmation */}

            <Modal
                title={`Revoke ${connectionType} Token`}
                open={deleteOpen}
                onClose={() => {
                    if (!deleting) setDeleteOpen(false);
                }}
            >

                <div className="space-y-4">

                    <div className="
                        flex items-start gap-3 rounded-md
                        border border-destructive/20
                        bg-destructive/5 p-3
                    ">

                        <AlertTriangle className="
                            size-5 shrink-0 text-destructive
                        " />

                        <div>

                            <p className="
                                text-sm font-semibold text-destructive
                            ">
                                Revoke connection access
                            </p>

                            <p className="
                                mt-1 text-xs text-muted-foreground
                            ">
                                The saved connection will be removed.
                                Its managed token, if present, will be
                                revoked in Instabox and retained in
                                the token history.
                            </p>

                        </div>

                    </div>

                    <p className="text-xs text-muted-foreground">
                        Active connections using the revoked token
                        may be disconnected. You can create a new
                        token after removing this configuration.
                    </p>

                    <div className="flex justify-end gap-2">

                        <Button
                            variant="outline"
                            disabled={deleting}
                            onClick={() => setDeleteOpen(false)}
                        >
                            Cancel
                        </Button>

                        <Button
                            variant="destructive"
                            disabled={busy}
                            onClick={() => void handleDelete()}
                        >

                            {deleting ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : (
                                <Trash2 className="size-4" />
                            )}

                            {deleting
                                ? "Revoking..."
                                : "Confirm Revocation"}

                        </Button>

                    </div>

                </div>

            </Modal>

        </>
    );
}