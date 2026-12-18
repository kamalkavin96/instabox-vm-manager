import { Image, Download, Copy, FolderOpen } from 'lucide-react';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';

import FilePreview from '../preview/FilePreview';

import { useFileTransfers } from '../../hooks/useFileTransfers';

import type { FileEntry } from '../../types/fileManager.types';

import { formatFileSize, formatFileDate } from '../../utils/fileManager.utils';

interface FilePreviewDialogProps {
  open: boolean;

  machineId: string;

  entry: FileEntry;

  onClose: () => void;
}

export default function FilePreviewDialog({
  open,
  machineId,
  entry,
  onClose,
}: FilePreviewDialogProps) {
  // ========================================================
  // TRANSFER MANAGER
  // ========================================================

  const { downloadFiles } = useFileTransfers();

  // ========================================================
  // DOWNLOAD
  // ========================================================

  const handleDownload = () => {
    const accepted = downloadFiles(machineId, [entry]);

    if (accepted > 0) {
      onClose();
    }
  };

  // ========================================================
  // COPY ABSOLUTE PATH
  // ========================================================

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText(entry.path);

      toast.success('Absolute path copied');
    } catch {
      toast.error('Unable to copy path');
    }
  };

  // ========================================================
  // DIALOG
  // ========================================================

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) {
          onClose();
        }
      }}
    >
      <DialogContent
        className={[
          'flex h-[85dvh] max-h-[90dvh]',
          'w-[calc(100vw-2rem)]',
          'min-h-0 flex-col overflow-hidden',
          'gap-0 p-0',
          'sm:max-w-5xl',
        ].join(' ')}
      >
        {/* Dialog header */}

        <DialogHeader className="shrink-0 border-b px-5 py-4 pr-12">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="bg-muted/30 flex size-10 shrink-0 items-center
                justify-center rounded-lg border"
            >
              <Image className="text-primary size-5" />
            </div>

            <div className="min-w-0">
              <DialogTitle className="truncate text-base" title={entry.name}>
                {entry.name}
              </DialogTitle>

              <DialogDescription
                className="mt-1 flex flex-wrap items-center gap-2 text-xs"
              >
                <span>Image preview</span>

                <span>·</span>

                <span>{formatFileSize(entry.size)}</span>

                {entry.modifiedAt && (
                  <>
                    <span>·</span>

                    <span>Modified {formatFileDate(entry.modifiedAt)}</span>
                  </>
                )}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Remote file path */}

        <div
          className="bg-muted/20 flex shrink-0 items-center gap-2 border-b px-4
            py-2"
        >
          <FolderOpen className="text-muted-foreground size-4 shrink-0" />

          <span
            title={entry.path}
            className="text-muted-foreground min-w-0 flex-1 truncate font-mono
              text-xs"
          >
            {entry.path}
          </span>

          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            title="Copy absolute path"
            aria-label="Copy absolute path"
            onClick={() => {
              void handleCopyPath();
            }}
          >
            <Copy className="size-3.5" />
          </Button>
        </div>

        {/* Image preview */}

        <div
          className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden p-3"
        >
          {open && (
            <FilePreview
              key={`${machineId}:${entry.path}`}
              machineId={machineId}
              entry={entry}
            />
          )}
        </div>

        {/* Dialog footer */}

        <DialogFooter className="shrink-0 items-center border-t px-4 py-3">
          <div className="text-muted-foreground mr-auto hidden text-xs sm:block">
            Previewing remote file via SFTP
          </div>

          <Button
            variant="outline"
            size="sm"
            disabled={entry.type !== 'FILE'}
            onClick={handleDownload}
          >
            <Download className="size-4" />
            Download
          </Button>

          <Button size="sm" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
