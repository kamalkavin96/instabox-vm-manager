import {
    FolderOpen,
    FolderSearch,
    AlertCircle,
    Loader2,
    FolderPlus,
    Upload,
    RefreshCw,
    SearchX,
} from "lucide-react";

import { Button } from "@/components/ui/button";

type EmptyStateType =
    | "empty"
    | "search"
    | "loading"
    | "error";

interface FileEmptyStateProps {

    type: EmptyStateType;

    message?: string;

    onRetry?: () => void;

    onCreateFolder?: () => void;

    onUpload?: () => void;

    onClearSearch?: () => void;
}

export default function FileEmptyState({
    type,
    message,
    onRetry,
    onCreateFolder,
    onUpload,
    onClearSearch,
}: FileEmptyStateProps) {

    const config = {

        empty: {
            icon: FolderOpen,
            title: "This folder is empty",
            description:
                "Upload files or create a folder to get started.",
        },

        search: {
            icon: FolderSearch,
            title: "No matching files",
            description:
                "Try another search or change the active filters.",
        },

        loading: {
            icon: Loader2,
            title: "Loading directory",
            description:
                "Retrieving files from the remote machine.",
        },

        error: {
            icon: AlertCircle,
            title: "Unable to load directory",
            description:
                "Check the connection or directory permissions and try again.",
        },

    }[type];

    const Icon = config.icon;

    return (
        <div className="flex min-h-64 flex-1 items-center justify-center p-6">

            <div className="flex max-w-sm flex-col items-center text-center">

                <div className="mb-4 flex size-16 items-center justify-center rounded-xl border bg-muted/40">

                    <Icon
                        className={
                            type === "loading"
                                ? "size-7 animate-spin text-primary"
                                : type === "error"
                                    ? "size-7 text-destructive"
                                    : "size-7 text-muted-foreground"
                        }
                    />

                </div>

                <h3 className="text-sm font-semibold">
                    {config.title}
                </h3>

                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {message || config.description}
                </p>

                <div className="mt-4 flex flex-wrap justify-center gap-2">

                    {type === "empty" && (

                        <>
                            {onCreateFolder && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={onCreateFolder}
                                >
                                    <FolderPlus className="mr-1.5 size-4" />
                                    New folder
                                </Button>
                            )}

                            {onUpload && (
                                <Button
                                    size="sm"
                                    onClick={onUpload}
                                >
                                    <Upload className="mr-1.5 size-4" />
                                    Upload files
                                </Button>
                            )}
                        </>

                    )}

                    {type === "error" && onRetry && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={onRetry}
                        >
                            <RefreshCw className="mr-1.5 size-4" />
                            Try again
                        </Button>
                    )}

                    {type === "search" && onClearSearch && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={onClearSearch}
                        >
                            <SearchX className="mr-1.5 size-4" />
                            Clear filters
                        </Button>
                    )}

                </div>

            </div>

        </div>
    );
}