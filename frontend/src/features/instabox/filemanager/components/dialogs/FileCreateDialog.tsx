import { useState } from "react";

import {
    FilePlus,
    FolderPlus,
    Loader2,
    Folder,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

import {
    useCreateFileMutation,
    useCreateFolderMutation,
} from "../../services/fileManagerApi";

import {
    validateFileName,
    getFileManagerError,
} from "../../utils/fileManager.utils";

interface FileCreateDialogProps {
    open: boolean;
    machineId: string;
    currentPath: string;
    type: "file" | "folder";
    existingNames: string[];
    onClose: () => void;
}

export default function FileCreateDialog({
    open,
    machineId,
    currentPath,
    type,
    existingNames,
    onClose,
}: FileCreateDialogProps) {

    const [name, setName] = useState("");

    const [error, setError] =
        useState<string | null>(null);

    const [createFile, { isLoading: creatingFile }] =
        useCreateFileMutation();

    const [createFolder, { isLoading: creatingFolder }] =
        useCreateFolderMutation();

    const busy = creatingFile || creatingFolder;

    const isFolder = type === "folder";

    const Icon = isFolder ? FolderPlus : FilePlus;

    const label = isFolder ? "folder" : "file";

    const reset = () => {
        setName("");
        setError(null);
    };

    const close = () => {
        if (busy) return;

        reset();
        onClose();
    };

    const handleSubmit = async () => {

        if (busy) return;

        setError(null);

        const validationError = validateFileName(name);

        if (validationError) {
            setError(validationError);
            return;
        }

        if (existingNames.includes(name)) {
            setError("An item with this name already exists");
            return;
        }

        try {

            const request = {
                machineId,
                path: currentPath,
                name,
            };

            if (isFolder) {

                await createFolder(request).unwrap();

            } else {

                await createFile(request).unwrap();
            }

            toast.success(
                `${isFolder ? "Folder" : "File"} created successfully`
            );

            reset();

            onClose();

        } catch (exception) {

            setError(getFileManagerError(exception));
        }
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                if (!value) close();
            }}
        >
            <DialogContent className="sm:max-w-md">

                <DialogHeader>

                    <DialogTitle className="flex items-center gap-2">
                        <Icon className="size-5 text-primary" />
                        New {label}
                    </DialogTitle>

                    <DialogDescription>
                        Create a new {label} in the current directory.
                    </DialogDescription>

                </DialogHeader>

                <form
                    className="space-y-4"
                    onSubmit={(event) => {
                        event.preventDefault();
                        void handleSubmit();
                    }}
                >

                    <div className="rounded-md border bg-muted/30 p-3">

                        <div className="mb-1 flex items-center gap-2 text-xs text-muted-foreground">
                            <Folder className="size-3.5" />
                            Location
                        </div>

                        <div className="break-all font-mono text-xs">
                            {currentPath}
                        </div>

                    </div>

                    <div className="space-y-2">

                        <Label htmlFor="new-file-name">
                            {isFolder ? "Folder name" : "File name"}
                        </Label>

                        <Input
                            id="new-file-name"
                            autoFocus
                            value={name}
                            disabled={busy}
                            placeholder={
                                isFolder
                                    ? "New folder"
                                    : "example.txt"
                            }
                            aria-invalid={Boolean(error)}
                            onChange={(event) => {
                                setName(event.target.value);
                                setError(null);
                            }}
                        />

                        {error && (
                            <p
                                role="alert"
                                className="text-xs text-destructive"
                            >
                                {error}
                            </p>
                        )}

                    </div>

                    <DialogFooter>

                        <Button
                            type="button"
                            variant="outline"
                            disabled={busy}
                            onClick={close}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="submit"
                            disabled={busy || !name.trim()}
                        >
                            {busy ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : (
                                <Icon className="size-4" />
                            )}

                            Create {label}

                        </Button>

                    </DialogFooter>

                </form>

            </DialogContent>
        </Dialog>
    );
}