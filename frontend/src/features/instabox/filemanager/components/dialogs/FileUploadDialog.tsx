import {
    useState,
} from "react";

import {
    Upload,
    File,
    X,
    AlertTriangle,
    FolderOpen,
} from "lucide-react";

import {
    Button,
} from "@/components/ui/button";

import {

    Dialog,

    DialogContent,

    DialogHeader,

    DialogTitle,

    DialogDescription,

    DialogFooter,

} from "@/components/ui/dialog";

import FileUploadDropzone from
    "../upload/FileUploadDropzone";

import {
    useFileTransfers,
} from "../../hooks/useFileTransfers";

import {

    formatFileSize,

    validateFileName,

} from "../../utils/fileManager.utils";

interface FileUploadDialogProps {

    open: boolean;

    machineId: string;

    currentPath: string;

    existingNames: string[];

    onClose: () => void;
}

export default function FileUploadDialog({

    open,

    machineId,

    currentPath,

    existingNames,

    onClose,

}: FileUploadDialogProps) {

    const [files, setFiles] =
        useState<File[]>([]);

    const [errors, setErrors] =
        useState<string[]>([]);

    const transfers =
        useFileTransfers();

    const totalSize = files.reduce(

        (total, file) =>
            total + file.size,

        0
    );

    // ========================================================
    // ADD FILES
    // ========================================================

    const handleFilesAdded = (
        incoming: File[]
    ) => {

        const messages: string[] = [];

        const next = [...files];

        const selectedNames = new Set(
            files.map((file) => file.name)
        );

        for (const file of incoming) {

            if (next.length >= 100) {

                messages.push(
                    "Maximum 100 files can be selected"
                );

                break;
            }

            const validationError =
                validateFileName(file.name);

            if (validationError) {

                messages.push(
                    `${file.name}: ${validationError}`
                );

                continue;
            }

            if (
                selectedNames.has(file.name)
            ) {

                messages.push(
                    `${file.name} is already selected`
                );

                continue;
            }

            if (
                existingNames.includes(file.name)
            ) {

                messages.push(
                    `${file.name} already exists in this directory`
                );

                continue;
            }

            next.push(file);

            selectedNames.add(file.name);
        }

        setFiles(next);

        setErrors(messages);
    };

    // ========================================================
    // REMOVE FILE
    // ========================================================

    const removeFile = (
        index: number
    ) => {

        setFiles((previous) =>

            previous.filter(
                (_, currentIndex) =>
                    currentIndex !== index
            )
        );
    };

    // ========================================================
    // START UPLOAD
    // ========================================================

    const handleUpload = () => {

        if (!files.length) return;

        const accepted =
            transfers.uploadFiles(

                machineId,

                currentPath,

                files
            );

        if (accepted === files.length) {

            onClose();

        } else if (accepted > 0) {

            // Some files may already be queued.
            // Close to prevent accidentally submitting them again.

            onClose();

        } else {

            setErrors([
                "No files could be queued. Check the transfer manager."
            ]);
        }
    };

    return (

        <Dialog

            open={open}

            onOpenChange={(value) => {

                if (!value) onClose();
            }}
        >

            <DialogContent className="flex max-h-[90dvh] flex-col overflow-hidden sm:max-w-xl">

                <DialogHeader>

                    <DialogTitle className="flex items-center gap-2">

                        <Upload className="size-5 text-primary" />

                        Upload files

                    </DialogTitle>

                    <DialogDescription>

                        Select files to upload to the remote machine.

                    </DialogDescription>

                </DialogHeader>

                {/* Destination */}

                <div className="flex items-start gap-2 rounded-md border bg-muted/30 p-3">

                    <FolderOpen className="mt-0.5 size-4 shrink-0 text-muted-foreground" />

                    <div className="min-w-0">

                        <p className="text-xs font-medium">

                            Destination

                        </p>

                        <p className="break-all font-mono text-xs text-muted-foreground">

                            {currentPath}

                        </p>

                    </div>

                </div>

                {/* Dropzone */}

                <FileUploadDropzone

                    onFilesAdded={handleFilesAdded}

                    onRejected={(rejections) => {

                        setErrors(

                            rejections.flatMap(
                                (rejection) =>

                                    rejection.errors.map(
                                        (error) =>

                                            `${rejection.file.name}: ${error.message}`
                                    )
                            )
                        );
                    }}
                />

                {/* Selected files */}

                {files.length > 0 && (

                    <div className="min-h-0 space-y-2">

                        <div className="flex items-center justify-between">

                            <p className="text-xs font-medium">

                                Selected files ({files.length})

                            </p>

                            <Button

                                variant="ghost"

                                size="sm"

                                className="h-7 text-xs"

                                onClick={() => {

                                    setFiles([]);

                                    setErrors([]);
                                }}
                            >

                                Clear all

                            </Button>

                        </div>

                        <div className="max-h-48 divide-y overflow-auto rounded-md border">

                            {files.map((file, index) => (

                                <div

                                    key={`${file.name}:${file.lastModified}`}

                                    className="flex items-center gap-3 p-2.5"
                                >

                                    <File className="size-5 shrink-0 text-muted-foreground" />

                                    <div className="min-w-0 flex-1">

                                        <p className="truncate text-xs font-medium">

                                            {file.name}

                                        </p>

                                        <p className="text-[11px] text-muted-foreground">

                                            {formatFileSize(file.size)}

                                        </p>

                                    </div>

                                    <Button

                                        variant="ghost"

                                        size="icon"

                                        className="size-7"

                                        aria-label={`Remove ${file.name}`}

                                        onClick={() =>
                                            removeFile(index)
                                        }
                                    >

                                        <X className="size-3.5" />

                                    </Button>

                                </div>

                            ))}

                        </div>

                    </div>

                )}

                {/* Validation messages */}

                {errors.length > 0 && (

                    <div className="max-h-28 space-y-1 overflow-auto rounded-md border border-amber-500/20 bg-amber-500/5 p-3">

                        {errors.map((error, index) => (

                            <div

                                key={index}

                                className="flex items-start gap-2 text-xs text-amber-700 dark:text-amber-400"
                            >

                                <AlertTriangle className="size-3.5 shrink-0" />

                                <span>{error}</span>

                            </div>

                        ))}

                    </div>

                )}

                <DialogFooter className="items-center">

                    <span className="mr-auto text-xs text-muted-foreground">

                        {files.length} files · {formatFileSize(totalSize)}

                    </span>

                    <Button

                        variant="outline"

                        onClick={onClose}
                    >

                        Cancel

                    </Button>

                    <Button

                        disabled={!files.length}

                        onClick={handleUpload}
                    >

                        <Upload className="size-4" />

                        Upload {files.length || ""}

                    </Button>

                </DialogFooter>

            </DialogContent>

        </Dialog>
    );
}