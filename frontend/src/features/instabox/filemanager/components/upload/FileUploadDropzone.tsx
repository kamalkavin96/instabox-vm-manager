import {
    useCallback,
} from "react";

import {
    useDropzone,
    type FileRejection,
} from "react-dropzone";

import {
    UploadCloud,
    FilePlus,
} from "lucide-react";

import { cn } from "@/lib/utils";

import {
    FILE_TRANSFER_CONFIG,
} from "../../constants/fileManager.constants";

interface FileUploadDropzoneProps {

    disabled?: boolean;

    onFilesAdded: (files: File[]) => void;

    onRejected?: (
        rejections: FileRejection[]
    ) => void;
}

export default function FileUploadDropzone({

    disabled = false,

    onFilesAdded,

    onRejected,

}: FileUploadDropzoneProps) {

    const onDrop = useCallback((

        acceptedFiles: File[],

        rejectedFiles: FileRejection[]

    ) => {

        if (acceptedFiles.length) {

            onFilesAdded(
                acceptedFiles
            );
        }

        if (rejectedFiles.length) {

            onRejected?.(
                rejectedFiles
            );
        }

    }, [
        onFilesAdded,
        onRejected,
    ]);

    const {

        getRootProps,

        getInputProps,

        isDragActive,

        isDragReject,

    } = useDropzone({

        onDrop,

        disabled,

        multiple: true,

        maxFiles: 100,

        maxSize:
            FILE_TRANSFER_CONFIG.MAX_UPLOAD_BYTES,

        noKeyboard: false,
    });

    return (

        <div

            {...getRootProps()}

            className={cn(

                "flex min-h-40 cursor-pointer flex-col",

                "items-center justify-center gap-3",

                "rounded-lg border-2 border-dashed p-6",

                "text-center transition-colors",

                "hover:border-primary hover:bg-primary/5",

                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",

                isDragActive &&
                    "border-primary bg-primary/10",

                isDragReject &&
                    "border-destructive bg-destructive/5",

                disabled &&
                    "pointer-events-none opacity-50"
            )}
        >

            <input {...getInputProps()} />

            <div className="flex size-12 items-center justify-center rounded-xl border bg-background">

                {isDragActive ? (

                    <FilePlus className="size-6 text-primary" />

                ) : (

                    <UploadCloud className="size-6 text-muted-foreground" />

                )}

            </div>

            <div className="space-y-1">

                <p className="text-sm font-medium">

                    {isDragActive

                        ? "Drop files here"

                        : "Drag and drop files here"}

                </p>

                <p className="text-xs text-muted-foreground">

                    or click to browse files

                </p>

            </div>

            <p className="text-[11px] text-muted-foreground">

                Maximum 1 GiB per file

            </p>

        </div>
    );
}