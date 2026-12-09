import {
    useEffect,
    useState,
} from "react";

import {
    Loader2,
    AlertCircle,
    ImageOff,
    ZoomIn,
    ZoomOut,
    RotateCcw,
    RotateCw,
    Maximize,
    RefreshCw,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import {
    fileTransferService,
} from "../../services/fileTransferService";

import type {
    FileEntry,
} from "../../types/fileManager.types";

import {
    isImageFile,
    canPreviewFile,
    formatFileSize,
    getFileManagerError,
} from "../../utils/fileManager.utils";

interface FilePreviewProps {

    machineId: string;

    entry: FileEntry;

    className?: string;
}

const ALLOWED_IMAGE_TYPES = new Set([
    "image/png",
    "image/jpeg",
    "image/gif",
    "image/webp",
]);

const MIN_ZOOM = 25;

const MAX_ZOOM = 400;

const ZOOM_STEP = 25;

export default function FilePreview({
    machineId,
    entry,
    className,
}: FilePreviewProps) {

    // ========================================================
    // PREVIEW STATE
    // ========================================================

    const [url, setUrl] =
        useState<string | null>(null);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState<string | null>(null);

    const [attempt, setAttempt] =
        useState(0);

    // ========================================================
    // IMAGE VIEW STATE
    // ========================================================

    const [zoom, setZoom] =
        useState(100);

    const [rotation, setRotation] =
        useState(0);

    const [fitToScreen, setFitToScreen] =
        useState(true);

    const [dimensions, setDimensions] =
        useState<{
            width: number;
            height: number;
        } | null>(null);

    // ========================================================
    // LOAD IMAGE
    // ========================================================

    useEffect(() => {

        const controller =
            new AbortController();

        let disposed = false;

        let objectUrl: string | null = null;

        setUrl(null);

        setError(null);

        setLoading(true);

        setDimensions(null);

        setZoom(100);

        setRotation(0);

        setFitToScreen(true);

        if (
            !isImageFile(entry) ||
            !canPreviewFile(entry)
        ) {

            setError(
                "Preview is not supported for this file"
            );

            setLoading(false);

            return;
        }

        fileTransferService.preview(
            machineId,
            entry.path,
            controller.signal
        )

            .then((blob) => {

                if (disposed) return;

                const contentType =
                    blob.type
                        .split(";")[0]
                        .trim()
                        .toLowerCase();

                if (
                    !ALLOWED_IMAGE_TYPES.has(
                        contentType
                    )
                ) {

                    throw new Error(
                        "Unsupported image content type"
                    );
                }

                objectUrl =
                    URL.createObjectURL(blob);

                setUrl(objectUrl);
            })

            .catch((exception) => {

                if (
                    disposed ||
                    controller.signal.aborted
                ) {
                    return;
                }

                setError(
                    getFileManagerError(
                        exception,
                        exception instanceof Error
                            ? exception.message
                            : "Unable to load image preview"
                    )
                );
            })

            .finally(() => {

                if (!disposed) {

                    setLoading(false);
                }
            });

        return () => {

            disposed = true;

            controller.abort();

            if (objectUrl) {

                URL.revokeObjectURL(
                    objectUrl
                );
            }
        };

    }, [
        machineId,
        entry.path,
        entry.extension,
        entry.type,
        entry.size,
        entry.modifiedAt,
        attempt,
    ]);

    // ========================================================
    // IMAGE CONTROLS
    // ========================================================

    const handleZoomIn = () => {

        setFitToScreen(false);

        setZoom((previous) =>
            Math.min(
                MAX_ZOOM,
                previous + ZOOM_STEP
            )
        );
    };

    const handleZoomOut = () => {

        setFitToScreen(false);

        setZoom((previous) =>
            Math.max(
                MIN_ZOOM,
                previous - ZOOM_STEP
            )
        );
    };

    const handleRotateLeft = () => {

        setRotation((previous) =>
            (previous - 90 + 360) % 360
        );
    };

    const handleRotateRight = () => {

        setRotation((previous) =>
            (previous + 90) % 360
        );
    };

    const handleReset = () => {

        setZoom(100);

        setRotation(0);

        setFitToScreen(true);
    };

    const handleRetry = () => {

        setAttempt((previous) =>
            previous + 1
        );
    };

    // ========================================================
    // LOADING STATE
    // ========================================================

    if (loading) {

        return (
            <div
                className={cn(
                    "flex min-h-64 flex-1 flex-col",
                    "items-center justify-center gap-3",
                    className
                )}
            >

                <Loader2 className="size-8 animate-spin text-primary" />

                <p className="text-sm text-muted-foreground">
                    Loading image preview...
                </p>

                <p className="text-xs text-muted-foreground">
                    {entry.name}
                </p>

            </div>
        );
    }

    // ========================================================
    // ERROR STATE
    // ========================================================

    if (error || !url) {

        return (
            <div
                className={cn(
                    "flex min-h-64 flex-1 flex-col",
                    "items-center justify-center gap-3 p-6",
                    "text-center",
                    className
                )}
            >

                <div className="flex size-14 items-center justify-center rounded-xl border bg-muted/30">

                    <ImageOff className="size-7 text-muted-foreground" />

                </div>

                <p className="text-sm font-medium">
                    Preview unavailable
                </p>

                <p className="max-w-md break-words text-xs text-muted-foreground">

                    {error || "Unable to display this image"}

                </p>

                <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRetry}
                >

                    <RefreshCw className="size-3.5" />

                    Retry

                </Button>

            </div>
        );
    }

    // ========================================================
    // IMAGE PREVIEW
    // ========================================================

    return (
        <div
            className={cn(
                "flex min-h-0 min-w-0 flex-1 flex-col",
                "overflow-hidden rounded-md border",
                className
            )}
        >

            {/* Image toolbar */}

            <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-background px-2 py-1.5">

                <div className="flex items-center gap-1">

                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        disabled={
                            !fitToScreen &&
                            zoom <= MIN_ZOOM
                        }
                        title="Zoom out"
                        aria-label="Zoom out"
                        onClick={handleZoomOut}
                    >
                        <ZoomOut className="size-4" />
                    </Button>

                    <span className="min-w-12 text-center text-xs font-medium">

                        {fitToScreen
                            ? "Fit"
                            : `${zoom}%`}

                    </span>

                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        disabled={
                            !fitToScreen &&
                            zoom >= MAX_ZOOM
                        }
                        title="Zoom in"
                        aria-label="Zoom in"
                        onClick={handleZoomIn}
                    >
                        <ZoomIn className="size-4" />
                    </Button>

                    <div className="mx-1 h-5 w-px bg-border" />

                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        title="Rotate left"
                        aria-label="Rotate left"
                        onClick={handleRotateLeft}
                    >
                        <RotateCcw className="size-4" />
                    </Button>

                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        title="Rotate right"
                        aria-label="Rotate right"
                        onClick={handleRotateRight}
                    >
                        <RotateCw className="size-4" />
                    </Button>

                    <div className="mx-1 h-5 w-px bg-border" />

                    <Button
                        variant={
                            fitToScreen
                                ? "secondary"
                                : "ghost"
                        }
                        size="icon"
                        className="size-8"
                        title="Fit to screen"
                        aria-label="Fit to screen"
                        onClick={() => {
                            setFitToScreen(true);
                        }}
                    >
                        <Maximize className="size-4" />
                    </Button>

                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 text-xs"
                        onClick={handleReset}
                    >
                        Reset
                    </Button>

                </div>

                {/* Image information */}

                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">

                    {dimensions && (

                        <span>
                            {dimensions.width}
                            {" × "}
                            {dimensions.height}
                        </span>

                    )}

                    <span>
                        {formatFileSize(entry.size)}
                    </span>

                </div>

            </div>

            {/* Image viewport */}

            <div
                className={cn(
                    "relative min-h-64 flex-1 overflow-auto",
                    "bg-muted/30"
                )}
                style={{
                    backgroundImage: `
                        linear-gradient(
                            45deg,
                            rgba(128,128,128,0.08) 25%,
                            transparent 25%
                        ),
                        linear-gradient(
                            -45deg,
                            rgba(128,128,128,0.08) 25%,
                            transparent 25%
                        ),
                        linear-gradient(
                            45deg,
                            transparent 75%,
                            rgba(128,128,128,0.08) 75%
                        ),
                        linear-gradient(
                            -45deg,
                            transparent 75%,
                            rgba(128,128,128,0.08) 75%
                        )
                    `,
                    backgroundSize: "20px 20px",
                    backgroundPosition:
                        "0 0, 0 10px, 10px -10px, -10px 0px",
                }}
            >

                <div
                    className={cn(
                        "flex min-h-full min-w-full",
                        "items-center justify-center p-6"
                    )}
                >

                    <img
                        src={url}
                        alt={entry.name}
                        draggable={false}
                        className={cn(
                            "block select-none object-contain",
                            fitToScreen
                                ? "max-h-[55dvh] max-w-full"
                                : "max-w-none"
                        )}
                        style={{
                            width:
                                !fitToScreen && dimensions
                                    ? dimensions.width *
                                        zoom / 100
                                    : undefined,

                            transform:
                                `rotate(${rotation}deg)`,

                            transformOrigin: "center",

                            transition:
                                "transform 150ms ease",
                        }}
                        onLoad={(event) => {

                            const image =
                                event.currentTarget;

                            setDimensions({
                                width: image.naturalWidth,
                                height: image.naturalHeight,
                            });
                        }}
                        onError={() => {

                            setError(
                                "The image could not be decoded"
                            );
                        }}
                    />

                </div>

            </div>

            {/* Preview footer */}

            <div className="flex items-center justify-between gap-2 border-t bg-background px-3 py-2">

                <span
                    title={entry.name}
                    className="truncate text-xs text-muted-foreground"
                >
                    {entry.name}
                </span>

                <span className="flex shrink-0 items-center gap-1 text-[10px] text-muted-foreground">

                    <AlertCircle className="size-3" />

                    Read-only preview

                </span>

            </div>

        </div>
    );
}