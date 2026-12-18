import { useFileTransport } from '../../hooks/useFileTransport';
import { useEffect, useState } from 'react';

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
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { fileTransferService } from '../../services/fileTransferService';

import type { FileEntry } from '../../types/fileManager.types';

import {
  isImageFile,
  canPreviewFile,
  formatFileSize,
  getFileManagerError,
} from '../../utils/fileManager.utils';

interface FilePreviewProps {
  machineId: string;

  entry: FileEntry;

  className?: string;
}

const ALLOWED_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
]);

const MIN_ZOOM = 25;

const MAX_ZOOM = 400;

const ZOOM_STEP = 25;

export default function FilePreview({
  machineId,
  entry,
  className,
}: FilePreviewProps) {
  const transport = useFileTransport();
  // ========================================================
  // PREVIEW STATE
  // ========================================================

  const [url, setUrl] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const [attempt, setAttempt] = useState(0);

  // ========================================================
  // IMAGE VIEW STATE
  // ========================================================

  const [zoom, setZoom] = useState(100);

  const [rotation, setRotation] = useState(0);

  const [fitToScreen, setFitToScreen] = useState(true);

  const [dimensions, setDimensions] = useState<{
    width: number;
    height: number;
  } | null>(null);

  // ========================================================
  // LOAD IMAGE
  // ========================================================

  useEffect(() => {
    const controller = new AbortController();

    let disposed = false;

    let objectUrl: string | null = null;

    setUrl(null);

    setError(null);

    setLoading(true);

    setDimensions(null);

    setZoom(100);

    setRotation(0);

    setFitToScreen(true);

    if (!isImageFile(entry) || !canPreviewFile(entry)) {
      setError('Preview is not supported for this file');

      setLoading(false);

      return;
    }

    fileTransferService
      .preview(machineId, entry.path, controller.signal, transport)

      .then((blob) => {
        if (disposed) return;

        const contentType = blob.type.split(';')[0].trim().toLowerCase();

        if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
          throw new Error('Unsupported image content type');
        }

        objectUrl = URL.createObjectURL(blob);

        setUrl(objectUrl);
      })

      .catch((exception) => {
        if (disposed || controller.signal.aborted) {
          return;
        }

        setError(
          getFileManagerError(
            exception,
            exception instanceof Error
              ? exception.message
              : 'Unable to load image preview'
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
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [
    machineId,
    transport,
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

    setZoom((previous) => Math.min(MAX_ZOOM, previous + ZOOM_STEP));
  };

  const handleZoomOut = () => {
    setFitToScreen(false);

    setZoom((previous) => Math.max(MIN_ZOOM, previous - ZOOM_STEP));
  };

  const handleRotateLeft = () => {
    setRotation((previous) => (previous - 90 + 360) % 360);
  };

  const handleRotateRight = () => {
    setRotation((previous) => (previous + 90) % 360);
  };

  const handleReset = () => {
    setZoom(100);

    setRotation(0);

    setFitToScreen(true);
  };

  const handleRetry = () => {
    setAttempt((previous) => previous + 1);
  };

  // ========================================================
  // LOADING STATE
  // ========================================================

  if (loading) {
    return (
      <div
        className={cn(
          'flex min-h-64 flex-1 flex-col',
          'items-center justify-center gap-3',
          className
        )}
      >
        <Loader2 className="text-primary size-8 animate-spin" />

        <p className="text-muted-foreground text-sm">
          Loading image preview...
        </p>

        <p className="text-muted-foreground text-xs">{entry.name}</p>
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
          'flex min-h-64 flex-1 flex-col',
          'items-center justify-center gap-3 p-6',
          'text-center',
          className
        )}
      >
        <div
          className="bg-muted/30 flex size-14 items-center justify-center
            rounded-xl border"
        >
          <ImageOff className="text-muted-foreground size-7" />
        </div>

        <p className="text-sm font-medium">Preview unavailable</p>

        <p className="text-muted-foreground max-w-md text-xs break-words">
          {error || 'Unable to display this image'}
        </p>

        <Button variant="outline" size="sm" onClick={handleRetry}>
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
        'flex min-h-0 min-w-0 flex-1 flex-col',
        'overflow-hidden rounded-md border',
        className
      )}
    >
      {/* Image toolbar */}

      <div
        className="bg-background flex flex-wrap items-center justify-between
          gap-2 border-b px-2 py-1.5"
      >
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            disabled={!fitToScreen && zoom <= MIN_ZOOM}
            title="Zoom out"
            aria-label="Zoom out"
            onClick={handleZoomOut}
          >
            <ZoomOut className="size-4" />
          </Button>

          <span className="min-w-12 text-center text-xs font-medium">
            {fitToScreen ? 'Fit' : `${zoom}%`}
          </span>

          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            disabled={!fitToScreen && zoom >= MAX_ZOOM}
            title="Zoom in"
            aria-label="Zoom in"
            onClick={handleZoomIn}
          >
            <ZoomIn className="size-4" />
          </Button>

          <div className="bg-border mx-1 h-5 w-px" />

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

          <div className="bg-border mx-1 h-5 w-px" />

          <Button
            variant={fitToScreen ? 'secondary' : 'ghost'}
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

        <div
          className="text-muted-foreground flex items-center gap-2 text-[11px]"
        >
          {dimensions && (
            <span>
              {dimensions.width}
              {' × '}
              {dimensions.height}
            </span>
          )}

          <span>{formatFileSize(entry.size)}</span>
        </div>
      </div>

      {/* Image viewport */}

      <div
        className={cn('relative min-h-64 flex-1 overflow-auto', 'bg-muted/30')}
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
          backgroundSize: '20px 20px',
          backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
        }}
      >
        <div
          className={cn(
            'flex min-h-full min-w-full',
            'items-center justify-center p-6'
          )}
        >
          <img
            src={url}
            alt={entry.name}
            draggable={false}
            className={cn(
              'block object-contain select-none',
              fitToScreen ? 'max-h-[55dvh] max-w-full' : 'max-w-none'
            )}
            style={{
              width:
                !fitToScreen && dimensions
                  ? (dimensions.width * zoom) / 100
                  : undefined,

              transform: `rotate(${rotation}deg)`,

              transformOrigin: 'center',

              transition: 'transform 150ms ease',
            }}
            onLoad={(event) => {
              const image = event.currentTarget;

              setDimensions({
                width: image.naturalWidth,
                height: image.naturalHeight,
              });
            }}
            onError={() => {
              setError('The image could not be decoded');
            }}
          />
        </div>
      </div>

      {/* Preview footer */}

      <div
        className="bg-background flex items-center justify-between gap-2
          border-t px-3 py-2"
      >
        <span
          title={entry.name}
          className="text-muted-foreground truncate text-xs"
        >
          {entry.name}
        </span>

        <span
          className="text-muted-foreground flex shrink-0 items-center gap-1
            text-[10px]"
        >
          <AlertCircle className="size-3" />
          Read-only preview
        </span>
      </div>
    </div>
  );
}
