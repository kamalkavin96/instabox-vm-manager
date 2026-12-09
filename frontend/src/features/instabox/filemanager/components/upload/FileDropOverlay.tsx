import {
    UploadCloud,
    AlertTriangle,
    FolderOpen,
} from "lucide-react";

import { cn } from "@/lib/utils";

// ============================================================
// INTERFACES
// ============================================================

interface FileDropOverlayProps {

    active: boolean;

    rejected?: boolean;

    currentPath: string;
}

// ============================================================
// FILE DROP OVERLAY
// ============================================================

export default function FileDropOverlay({

    active,

    rejected = false,

    currentPath,

}: FileDropOverlayProps) {

    if (!active) {

        return null;
    }

    const Icon = rejected

        ? AlertTriangle

        : UploadCloud;

    return (

        <div

            role="status"

            aria-live="polite"

            className={cn(

                "pointer-events-none absolute inset-2 z-30",

                "flex items-center justify-center",

                "rounded-xl border-2 border-dashed",

                "backdrop-blur-sm transition-colors",

                rejected

                    ? "border-destructive bg-destructive/10"

                    : "border-primary bg-primary/10"
            )}
        >

            <div className="
                flex max-w-sm flex-col
                items-center gap-4
                rounded-xl border
                bg-background p-6
                text-center shadow-lg
            ">

                {/* Upload icon */}

                <div

                    className={cn(

                        "flex size-16 items-center",

                        "justify-center rounded-2xl",

                        rejected

                            ? "bg-destructive/10 text-destructive"

                            : "bg-primary/10 text-primary"
                    )}
                >

                    <Icon className="size-8" />

                </div>

                {/* Title */}

                <div className="space-y-1">

                    <h3 className="text-base font-semibold">

                        {rejected

                            ? "Some files cannot be uploaded"

                            : "Drop files to upload"}

                    </h3>

                    <p className="text-xs text-muted-foreground">

                        {rejected

                            ? "Check file size and upload limits."

                            : "Files will be added to the transfer queue."}

                    </p>

                </div>

                {/* Destination directory */}

                <div className="
                    flex max-w-full items-center
                    gap-2 rounded-md border
                    bg-muted/40 px-3 py-2
                ">

                    <FolderOpen className="
                        size-4 shrink-0
                        text-muted-foreground
                    " />

                    <span className="
                        break-all font-mono
                        text-xs text-muted-foreground
                    ">

                        {currentPath}

                    </span>

                </div>

                <span className="text-[11px] text-muted-foreground">

                    Maximum 1 GiB per file

                </span>

            </div>

        </div>
    );
}