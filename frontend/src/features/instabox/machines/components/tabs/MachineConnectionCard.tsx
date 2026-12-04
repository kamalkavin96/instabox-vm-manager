import { useState } from "react";

import {
    KeyRound,
    FolderOpen,
    Eye,
    EyeOff,
    Pencil,
    Plus,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import AppCopyButton from "@/components/common/AppCopyButton";

import {
    useWorkspaceConnectionQuery,
    useSaveConnectionMutation,
    type ConnectionKind,
} from "../../services/machineWorkspaceApi";

import {
    Panel,
    Modal,
    Field,
    Failure,
    inputClass,
} from "./WorkspaceShared";

interface Props {
    machineId: string;
    kind: ConnectionKind;
    guestUser?: string | null;
}

export default function MachineConnectionCard({
    machineId,
    kind,
    guestUser,
}: Readonly<Props>) {

    const query = useWorkspaceConnectionQuery({
        id: machineId,
        kind,
    });

    const [save, { isLoading: saving }] =
        useSaveConnectionMutation();

    const [open, setOpen] = useState(false);
    const [reveal, setReveal] = useState(false);

    const [draft, setDraft] = useState({
        host: "",
        port: 2222,
        username: "",
        secretKey: "",
    });

    const config = query.data;

    const Icon = kind === "ssh" ? KeyRound : FolderOpen;

    const command = config
        ? `${kind} ${kind === "ssh" ? "-p" : "-P"} ${config.port} ${reveal ? config.username : "***"}@${config.host}`
        : "";

    const handleOpen = () => {
        setDraft({
            host: config?.host ?? "ssh.instabox.sh",
            port: config?.port ?? 2222,
            username: config?.username ?? guestUser ?? "",
            secretKey: "",
        });

        setOpen(true);
    };

    const handleSave = async () => {
        const host = draft.host.trim();
        const username = draft.username.trim();

        if (!host || !username) {
            toast.warning("Host and username are required");
            return;
        }

        if (
            !Number.isInteger(draft.port) ||
            draft.port < 1 ||
            draft.port > 65535
        ) {
            toast.warning("Invalid port number");
            return;
        }

        try {
            await save({
                id: machineId,
                kind,
                create: !config,
                body: {
                    host,
                    port: draft.port,
                    username,
                    ...(draft.secretKey.trim()
                        ? { secretKey: draft.secretKey }
                        : {}),
                },
            }).unwrap();

            setOpen(false);

            setDraft((previous) => ({
                ...previous,
                secretKey: "",
            }));

            toast.success("Configuration saved");

        } catch {
            toast.error("Failed to save configuration");
        }
    };

    return (
        <>
            <Panel
                title={`${kind.toUpperCase()} Connection`}
                actions={
                    <Button
                        size="sm"
                        variant="outline"
                        disabled={query.isLoading || query.isError}
                        onClick={handleOpen}
                    >
                        {config ? (
                            <Pencil className="size-3.5 text-primary" />
                        ) : (
                            <Plus className="size-3.5 text-primary" />
                        )}

                        {config ? "Edit" : "Configure"}
                    </Button>
                }
            >
                {query.isError ? (
                    <Failure retry={() => void query.refetch()} />
                ) : query.isLoading ? (
                    <p className="text-xs text-muted-foreground">
                        Loading configuration...
                    </p>
                ) : config ? (
                    <div className="space-y-3">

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

                        <dl className="grid grid-cols-2 gap-3 text-xs">

                            <dt className="text-muted-foreground">
                                Host
                            </dt>
                            <dd className="font-medium break-all">
                                {config.host}
                            </dd>

                            <dt className="text-muted-foreground">
                                Port
                            </dt>
                            <dd className="font-mono">
                                {config.port}
                            </dd>

                            <dt className="text-muted-foreground">
                                Username
                            </dt>

                            <dd className="flex items-center gap-1">
                                <span className="break-all">
                                    {reveal ? config.username : "********"}
                                </span>

                                <Button
                                    size="icon"
                                    variant="ghost"
                                    className="size-6"
                                    aria-label="Toggle username visibility"
                                    onClick={() => setReveal(!reveal)}
                                >
                                    {reveal
                                        ? <EyeOff className="size-3.5" />
                                        : <Eye className="size-3.5" />
                                    }
                                </Button>
                            </dd>

                            <dt className="text-muted-foreground">
                                Secret Key
                            </dt>

                            <dd>
                                {config.hasSecretKey
                                    ? "Configured"
                                    : "Not configured"}
                            </dd>

                        </dl>

                        <div className="
                            flex items-center gap-2 rounded-md
                            border bg-muted/30 p-2
                        ">
                            <code className="min-w-0 flex-1 break-all text-xs">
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
                        flex min-h-32 flex-col items-center
                        justify-center gap-2
                    ">
                        <Icon className="size-6 text-muted-foreground" />

                        <p className="text-sm font-medium">
                            Not configured
                        </p>

                        <p className="text-xs text-muted-foreground">
                            Configure your {kind.toUpperCase()} connection.
                        </p>
                    </div>
                )}
            </Panel>

            <Modal
                title={`Configure ${kind.toUpperCase()}`}
                open={open}
                onClose={() => {
                    if (!saving) {
                        setOpen(false);
                        setDraft((previous) => ({
                            ...previous,
                            secretKey: "",
                        }));
                    }
                }}
            >
                <form
                    className="space-y-4"
                    onSubmit={(event) => {
                        event.preventDefault();
                        void handleSave();
                    }}
                >
                    <Field label="Host">
                        <input
                            required
                            className={inputClass}
                            value={draft.host}
                            onChange={(event) =>
                                setDraft({
                                    ...draft,
                                    host: event.target.value,
                                })
                            }
                        />
                    </Field>

                    <Field label="Port">
                        <input
                            required
                            type="number"
                            min={1}
                            max={65535}
                            className={inputClass}
                            value={draft.port}
                            onChange={(event) =>
                                setDraft({
                                    ...draft,
                                    port: Number(event.target.value),
                                })
                            }
                        />
                    </Field>

                    <Field label="Username">
                        <input
                            required
                            className={inputClass}
                            value={draft.username}
                            onChange={(event) =>
                                setDraft({
                                    ...draft,
                                    username: event.target.value,
                                })
                            }
                        />
                    </Field>

                    <Field label="Secret key (optional)">
                        <textarea
                            className="
                                min-h-24 rounded-md border
                                bg-background p-2 font-mono text-xs
                            "
                            value={draft.secretKey}
                            onChange={(event) =>
                                setDraft({
                                    ...draft,
                                    secretKey: event.target.value,
                                })
                            }
                        />
                    </Field>

                    <p className="text-xs text-muted-foreground">
                        Leave the secret key empty to preserve the existing key.
                    </p>

                    <div className="flex justify-end gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            disabled={saving}
                            onClick={() => {
                                setOpen(false);
                                setDraft((previous) => ({
                                    ...previous,
                                    secretKey: "",
                                }));
                            }}
                        >
                            Cancel
                        </Button>

                        <Button type="submit" disabled={saving}>
                            {saving ? "Saving..." : "Save Configuration"}
                        </Button>
                    </div>
                </form>
            </Modal>
        </>
    );
}