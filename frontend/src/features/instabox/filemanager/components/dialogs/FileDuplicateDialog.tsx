import { useState } from "react";

import {
    Files,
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
    useDuplicateFileMutation,
} from "../../services/fileManagerApi";

import {
    getDuplicateName,
    validateFileName,
    getFileManagerError,
} from "../../utils/fileManager.utils";

interface FileDuplicateDialogProps {
    open: boolean;
    machineId: string;
    entry: FileEntry;
    existingNames: string[];
    onClose: () => void;
}

export default function FileDuplicateDialog({
    open,
    machineId,
    entry,
    existingNames,
    onClose,
}: FileDuplicateDialogProps) {

    const [name, setName] = useState(
        () => getDuplicateName(entry, existingNames)
    );

    const [error, setError] =
        useState<string | null>(null);

    const [duplicateFile, { isLoading }] =
        useDuplicateFileMutation();

    const handleSubmit = async () => {

        if (isLoading) return;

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

            await duplicateFile({
                machineId,
                path: entry.path,
                newName: name,
            }).unwrap();

            toast.success("Item duplicated successfully");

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
            <DialogContent className="sm:max-w-md">

                <DialogHeader>

                    <DialogTitle className="flex items-center gap-2">
                        <Files className="size-5 text-primary" />
                        Duplicate item
                    </DialogTitle>

                    <DialogDescription>
                        Create a copy in the same directory.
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

                        <Label htmlFor="duplicate-name">
                            Copy name
                        </Label>

                        <Input
                            id="duplicate-name"
                            autoFocus
                            value={name}
                            disabled={isLoading}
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
                            disabled={isLoading || !name.trim()}
                        >
                            {isLoading ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : (
                                <Files className="size-4" />
                            )}

                            Duplicate

                        </Button>

                    </DialogFooter>

                </form>

            </DialogContent>
        </Dialog>
    );
}