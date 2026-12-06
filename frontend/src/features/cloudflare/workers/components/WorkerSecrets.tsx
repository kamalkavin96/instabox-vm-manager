import { useState } from "react";

import {
    KeyRound,
    Plus,
    Trash2,
    Pencil,
    Loader2,
    RefreshCw,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";

import {
    AlertDialog,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogFooter,
} from "@/components/ui/alert-dialog";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import {
    useGetCloudflareWorkerSecretsQuery,
    usePutCloudflareWorkerSecretMutation,
    useDeleteCloudflareWorkerSecretMutation,
} from "../api/cloudflareWorkerApi";

import { workerSecretSchema } from "../schemas/worker.schema";

import type {
    WorkerIdentifier,
} from "../types/worker.types";

import { getErrorMessage } from "../utils/worker.utils";

export function WorkerSecrets(args: WorkerIdentifier) {

    const secrets = useGetCloudflareWorkerSecretsQuery(args);

    const [putSecret, putState] =
        usePutCloudflareWorkerSecretMutation();

    const [deleteSecret, deleteState] =
        useDeleteCloudflareWorkerSecretMutation();

    const [open, setOpen] = useState(false);

    const [editing, setEditing] = useState(false);

    const [name, setName] = useState("");
    const [text, setText] = useState("");

    const [deleteName, setDeleteName] =
        useState<string | null>(null);

    const openModal = (secretName?: string) => {

        setName(secretName ?? "");
        setText("");
        setEditing(Boolean(secretName));
        setOpen(true);
    };

    const closeModal = () => {

        setName("");
        setText("");
        setOpen(false);
        setEditing(false);
        putState.reset();
    };

    const handleSave = async () => {

        const validation = workerSecretSchema.safeParse({
            name,
            text,
        });

        if (!validation.success) {
            toast.error(
                validation.error.issues[0]?.message
                ?? "Invalid secret"
            );
            return;
        }

        if (
            !editing &&
            secrets.data?.some(
                (secret) => secret.name === validation.data.name
            )
        ) {
            toast.error("Secret already exists. Use Replace.");
            return;
        }

        try {
            await putSecret({
                ...args,
                body: validation.data,
            }).unwrap();

            toast.success(
                editing ? "Secret replaced" : "Secret created"
            );

            closeModal();

        } catch (error) {
            toast.error(
                getErrorMessage(error, "Failed to save secret")
            );
        }
    };

    const handleDelete = async () => {

        if (!deleteName) return;

        try {
            await deleteSecret({
                ...args,
                secretName: deleteName,
            }).unwrap();

            toast.success("Secret deleted");

            setDeleteName(null);

        } catch (error) {
            toast.error(
                getErrorMessage(error, "Failed to delete secret")
            );
        }
    };

    return (
        <>
            <Card>

                <CardHeader>

                    <div className="flex flex-wrap items-center justify-between gap-2">

                        <CardTitle className="flex items-center gap-2">
                            <KeyRound className="size-5" />
                            Secrets
                        </CardTitle>

                        <div className="flex gap-2">

                            <Button
                                variant="outline"
                                size="icon"
                                disabled={secrets.isFetching}
                                onClick={() => secrets.refetch()}
                                aria-label="Refresh secrets"
                            >
                                <RefreshCw className="size-4" />
                            </Button>

                            <Button
                                size="sm"
                                disabled={secrets.isLoading || secrets.isError}
                                onClick={() => openModal()}
                            >
                                <Plus className="size-4" />
                                Add Secret
                            </Button>

                        </div>

                    </div>

                </CardHeader>

                <CardContent>

                    {secrets.isLoading ? (

                        <p className="py-8 text-center text-sm">
                            Loading secrets...
                        </p>

                    ) : secrets.isError ? (

                        <p className="py-8 text-center text-sm text-destructive">
                            Unable to load secrets.
                        </p>

                    ) : !secrets.data?.length ? (

                        <p className="py-8 text-center text-sm text-muted-foreground">
                            No secrets configured.
                        </p>

                    ) : (

                        <Table>

                            <TableHeader>
                                <TableRow>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead>Value</TableHead>
                                    <TableHead className="text-right">
                                        Actions
                                    </TableHead>
                                </TableRow>
                            </TableHeader>

                            <TableBody>

                                {secrets.data.map((secret) => (

                                    <TableRow key={secret.name}>

                                        <TableCell className="font-mono font-medium">
                                            {secret.name}
                                        </TableCell>

                                        <TableCell>
                                            <Badge variant="secondary">
                                                {secret.type}
                                            </Badge>
                                        </TableCell>

                                        <TableCell className="text-muted-foreground">
                                            ••••••••••••
                                        </TableCell>

                                        <TableCell>

                                            <div className="flex justify-end gap-1">

                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        openModal(secret.name)
                                                    }
                                                >
                                                    <Pencil className="size-4" />
                                                    Replace
                                                </Button>

                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label={`Delete ${secret.name}`}
                                                    onClick={() =>
                                                        setDeleteName(secret.name)
                                                    }
                                                >
                                                    <Trash2 className="size-4 text-destructive" />
                                                </Button>

                                            </div>

                                        </TableCell>

                                    </TableRow>

                                ))}

                            </TableBody>

                        </Table>

                    )}

                </CardContent>

            </Card>

            <Dialog
                open={open}
                onOpenChange={(value) => {
                    if (!value && !putState.isLoading) {
                        closeModal();
                    }
                }}
            >
                <DialogContent>

                    <DialogHeader>

                        <DialogTitle>
                            {editing ? "Replace Secret" : "Add Secret"}
                        </DialogTitle>

                        <DialogDescription>
                            Secret values cannot be retrieved after saving.
                        </DialogDescription>

                    </DialogHeader>

                    <form
                        className="space-y-4"
                        onSubmit={(event) => {
                            event.preventDefault();
                            void handleSave();
                        }}
                    >

                        <div className="space-y-2">

                            <Label htmlFor="secret-name">
                                Secret Name
                            </Label>

                            <Input
                                id="secret-name"
                                placeholder="DATABASE_PASSWORD"
                                value={name}
                                disabled={editing || putState.isLoading}
                                onChange={(event) =>
                                    setName(event.target.value)
                                }
                            />

                        </div>

                        <div className="space-y-2">

                            <Label htmlFor="secret-value">
                                Secret Value
                            </Label>

                            <Input
                                id="secret-value"
                                type="password"
                                value={text}
                                autoComplete="off"
                                spellCheck={false}
                                disabled={putState.isLoading}
                                onChange={(event) =>
                                    setText(event.target.value)
                                }
                            />

                        </div>

                        <DialogFooter>

                            <Button
                                type="button"
                                variant="outline"
                                disabled={putState.isLoading}
                                onClick={closeModal}
                            >
                                Cancel
                            </Button>

                            <Button
                                type="submit"
                                disabled={
                                    putState.isLoading ||
                                    !name.trim() ||
                                    !text
                                }
                            >
                                {putState.isLoading && (
                                    <Loader2 className="size-4 animate-spin" />
                                )}

                                Save Secret
                            </Button>

                        </DialogFooter>

                    </form>

                </DialogContent>
            </Dialog>

            <AlertDialog
                open={deleteName !== null}
                onOpenChange={(value) => {
                    if (!value && !deleteState.isLoading) {
                        setDeleteName(null);
                    }
                }}
            >
                <AlertDialogContent>

                    <AlertDialogHeader>

                        <AlertDialogTitle>
                            Delete Secret
                        </AlertDialogTitle>

                        <AlertDialogDescription>
                            Delete {deleteName}? Applications depending
                            on this secret may stop working.
                        </AlertDialogDescription>

                    </AlertDialogHeader>

                    <AlertDialogFooter>

                        <Button
                            variant="outline"
                            disabled={deleteState.isLoading}
                            onClick={() => setDeleteName(null)}
                        >
                            Cancel
                        </Button>

                        <Button
                            variant="destructive"
                            disabled={deleteState.isLoading}
                            onClick={handleDelete}
                        >
                            {deleteState.isLoading && (
                                <Loader2 className="size-4 animate-spin" />
                            )}

                            Delete Secret
                        </Button>

                    </AlertDialogFooter>

                </AlertDialogContent>
            </AlertDialog>

        </>
    );
}