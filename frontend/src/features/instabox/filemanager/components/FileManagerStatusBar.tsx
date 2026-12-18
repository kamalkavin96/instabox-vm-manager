import {
  Circle,
  Folder,
  File,
  Clipboard,
  Loader2,
  Wifi,
  WifiOff,
} from 'lucide-react';

import { useFileTransport } from '../hooks/useFileTransport';
import { cn } from '@/lib/utils';

import type { FileEntry } from '../types/fileManager.types';

import { formatFileSize } from '../utils/fileManager.utils';

interface FileManagerStatusBarProps {
  totalEntries: number;

  visibleEntries: number;

  directoryCount: number;

  fileCount: number;

  selectedEntries: FileEntry[];

  clipboardCount: number;

  connected: boolean;

  refreshing?: boolean;
}

export default function FileManagerStatusBar({
  totalEntries,
  visibleEntries,
  directoryCount,
  fileCount,
  selectedEntries,
  clipboardCount,
  connected,
  refreshing = false,
}: FileManagerStatusBarProps) {
  const transport = useFileTransport();
  const selectedSize = selectedEntries.reduce(
    (total, entry) => total + (entry.type === 'FILE' ? entry.size : 0),
    0
  );

  return (
    <footer
      className="bg-muted/20 text-muted-foreground flex min-h-8 flex-wrap
        items-center gap-x-3 gap-y-1 border-t px-3 py-1.5 text-[11px]"
    >
      <span className="tabular-nums">
        {visibleEntries === totalEntries
          ? `${totalEntries} items`
          : `${visibleEntries} of ${totalEntries} items`}
      </span>

      <span className="hidden items-center gap-1 sm:flex">
        <Folder className="size-3.5" />
        {directoryCount} folders
      </span>

      <span className="hidden items-center gap-1 sm:flex">
        <File className="size-3.5" />
        {fileCount} files
      </span>

      {selectedEntries.length > 0 && (
        <>
          <Circle className="size-1 fill-current" />

          <span className="text-foreground font-medium">
            {selectedEntries.length} selected
          </span>

          <span>{formatFileSize(selectedSize)} in selected files</span>
        </>
      )}

      {clipboardCount > 0 && (
        <span className="text-primary flex items-center gap-1">
          <Clipboard className="size-3.5" />
          {clipboardCount} in clipboard
        </span>
      )}

      <div className="flex-1" />

      {refreshing && (
        <span className="flex items-center gap-1">
          <Loader2 className="size-3 animate-spin" />
          Refreshing
        </span>
      )}

      <span
        className={cn(
          'flex items-center gap-1.5 font-medium',
          connected
            ? 'text-emerald-600 dark:text-emerald-400'
            : 'text-destructive'
        )}
      >
        {connected ? (
          <Wifi className="size-3.5" />
        ) : (
          <WifiOff className="size-3.5" />
        )}
        {transport === 'api' ? 'REST API' : 'SFTP'} {connected ? 'Online' : 'Offline'}
      </span>
    </footer>
  );
}
