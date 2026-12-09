import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    Pencil,
    Loader2,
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

import FileIcon from "../FileIcon";

import type {
    FileEntry,
} from "../../types/fileManager.types";

import {
    useRenameFileMutation,
} from "../../services/fileManagerApi";

import {
    validateFileName,
    getFileManagerError,
} from "../../utils/fileManager.utils";

interface FileRenameDialogProps {
    open: boolean;
    machineId: string;
    entry: FileEntry;
    existingNames: string[];
    onClose: () => void;
}

export default function FileRenameDialog({
    open,
    machineId,
    entry,
    existingNames,
    onClose,
}: FileRenameDialogProps) {

    const [name, setName] = useState(entry.name);

    const [error, setError] =
        useState<string | null>(null);

    const inputRef = useRef<HTMLInputElement>(null);

    const [renameFile, { isLoading }] =
        useRenameFileMutation();

    useEffect(() => {

        if (open) {
            setName(entry.name);
            setError(null);
        }

    }, [open, entry.path, entry.name]);

    const selectFileName = () => {

        const input = inputRef.current;

        if (!input) return;

        input.focus();

        const dotIndex = entry.name.lastIndexOf(".");

        if (entry.type === "FILE" && dotIndex > 0) {

            input.setSelectionRange(0, dotIndex);

        } else {

            input.select();
        }
    };

    const handleSubmit = async () => {

        if (isLoading || name === entry.name) return;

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

            await renameFile({
                machineId,
                path: entry.path,
                newName: name,
            }).unwrap();

            toast.success("Renamed successfully");

            onClose();

        } catch (exception) {

            setError(getFileManagerError(exception));
        }
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                if (!value && !isLoading) onClose();
            }}
        >
            <DialogContent
                className="sm:max-w-md"
                onOpenAutoFocus={(event) => {
                    event.preventDefault();
                    selectFileName();
                }}
            >

                <DialogHeader>

                    <DialogTitle className="flex items-center gap-2">
                        <Pencil className="size-5 text-primary" />
                        Rename
                    </DialogTitle>

                    <DialogDescription>
                        Enter a new name for the selected item.
                    </DialogDescription>

                </DialogHeader>

                <div className="flex items-center gap-3 rounded-md border bg-muted/30 p-3">

                    <FileIcon entry={entry} size="lg" />

                    <div className="min-w-0">

                        <p className="truncate text-sm font-medium">
                            {entry.name}
                        </p>

                        <p className="break-all font-mono text-xs text-muted-foreground">
                            {entry.path}
                        </p>

                    </div>

                </div>

                <form
                    className="space-y-4"
                    onSubmit={(event) => {
                        event.preventDefault();
                        void handleSubmit();
                    }}
                >

                    <div className="space-y-2">

                        <Label htmlFor="rename-file">
                            New name
                        </Label>

                        <Input
                            id="rename-file"
                            ref={inputRef}
                            value={name}
                            disabled={isLoading}
                            aria-invalid={Boolean(error)}
                            onChange={(event) => {
                                setName(event.target.value);
                                setError(null);
                            }}
                        />

                        {error && (
                            <p role="alert" className="text-xs text-destructive">
                                {error}
                            </p>
                        )}

                    </div>

                    <DialogFooter>

                        <Button
                            type="button"
                            variant="outline"
                            disabled={isLoading}
                            onClick={onClose}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="submit"
                            disabled={
                                isLoading ||
                                !name.trim() ||
                                name === entry.name
                            }
                        >
                            {isLoading ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : (
                                <Pencil className="size-4" />
                            )}

                            Rename

                        </Button>

                    </DialogFooter>

                </form>

            </DialogContent>
        </Dialog>
    );
}