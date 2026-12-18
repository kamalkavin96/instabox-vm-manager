import { Trash2, Loader2, ExternalLink, Download } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useRemoveHfFileMutation, errorMessage, hubLink } from '../../shared/hubManagementApi';
import { reportReceipt } from '../../shared/ResourceActions';
import { useMemo, useState } from 'react';

import {
  ArrowUp,
  ChevronRight,
  File,
  Folder,
  FolderOpen,
  HardDrive,
  Home,
  RefreshCw,
  Search,
  Copy,
  AlertCircle,
} from 'lucide-react';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import { useGetHuggingFaceBucketFilesQuery } from '../api/huggingFaceBucketApi';

import type { HuggingFaceBucketIdentifier } from '../types/bucket.types';

import {
  formatBytes,
  formatDate,
  getFileName,
  isDirectory,
} from '../utils/bucket.utils';

interface Props {
  identifier: HuggingFaceBucketIdentifier;
  bucketUri: string;
}

const BucketFileExplorer = ({ identifier, bucketUri }: Props) => {
  const [prefix, setPrefix] = useState('');
  const bucketWeb = hubLink({ kind: 'buckets', accountId: identifier.accountId, owner: identifier.owner, name: identifier.bucketName });
  const [deletePath, setDeletePath] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState('');
  const [remove, removing] = useRemoveHfFileMutation();
  const deleteFile = async () => {
    if (!deletePath || confirmation !== deletePath || removing.isLoading) return;
    try {
      const r = await remove({ kind: 'buckets', accountId: identifier.accountId, owner: identifier.owner, name: identifier.bucketName, path: deletePath }).unwrap();
      reportReceipt(r, 'File deleted');
      setDeletePath(null);
    } catch (e) { toast.error(errorMessage(e)); }
  };

  const [search, setSearch] = useState('');

  const {
    currentData: files = [],
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetHuggingFaceBucketFilesQuery({
    ...identifier,

    prefix,

    recursive: false,
  });

  const breadcrumbs = prefix.split('/').filter(Boolean);

  const filteredFiles = useMemo(() => {
    const query = search.trim().toLowerCase();

    return files
      .filter((file) => getFileName(file.path).toLowerCase().includes(query))
      .sort((first, second) => {
        const firstDirectory = isDirectory(first.type);

        const secondDirectory = isDirectory(second.type);

        if (firstDirectory !== secondDirectory) {
          return firstDirectory ? -1 : 1;
        }

        return first.path.localeCompare(second.path);
      });
  }, [files, search]);

  const folderCount = files.filter((file) => isDirectory(file.type)).length;

  const fileCount = files.length - folderCount;

  const totalSize = files.reduce(
    (total, file) => total + (isDirectory(file.type) ? 0 : (file.size ?? 0)),
    0
  );

  const navigateTo = (path: string) => {
    setPrefix(path);

    setSearch('');
  };

  const navigateUp = () => {
    navigateTo(breadcrumbs.slice(0, -1).join('/'));
  };

  const copyFilePath = async (path: string) => {
    try {
      await navigator.clipboard.writeText(`${bucketUri}/${path}`);

      toast.success('File path copied');
    } catch {
      toast.error('Unable to copy file path');
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}

      <div className="bg-card rounded-xl border">
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <Button
            variant="outline"
            size="icon"
            disabled={!prefix}
            onClick={navigateUp}
            title="Parent directory"
          >
            <ArrowUp className="size-4" />
          </Button>

          <Button
            variant="outline"
            size="icon"
            onClick={() => navigateTo('')}
            title="Root directory"
          >
            <Home className="size-4" />
          </Button>

          <div
            className="flex min-w-0 flex-1 flex-wrap items-center gap-1 text-sm"
          >
            <button
              onClick={() => navigateTo('')}
              className="hover:text-primary font-medium"
            >
              Root
            </button>

            {breadcrumbs.map((segment, index) => (
              <div key={index} className="flex items-center gap-1">
                <ChevronRight className="text-muted-foreground size-4" />

                <button
                  className="hover:text-primary"
                  onClick={() =>
                    navigateTo(breadcrumbs.slice(0, index + 1).join('/'))
                  }
                >
                  {segment}
                </button>
              </div>
            ))}
          </div>

          <Button variant="outline" size="sm" asChild><a href={bucketWeb} target="_blank" rel="noreferrer"><ExternalLink className="size-4" /> Upload / manage in Hub</a></Button>
          <Button
            variant="outline"
            size="icon"
            disabled={isFetching}
            onClick={() => refetch()}
            title="Refresh files"
          >
            <RefreshCw
              className={`size-4 ${isFetching ? 'animate-spin' : ''}`}
            />
          </Button>
        </div>

        <div className="flex flex-col gap-3 p-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search
              className="text-muted-foreground absolute top-1/2 left-3 size-4
                -translate-y-1/2"
            />

            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search current folder..."
              className="pl-9"
            />
          </div>

          <div
            className="text-muted-foreground flex flex-wrap items-center gap-4
              text-xs"
          >
            <span className="flex items-center gap-1.5">
              <Folder className="size-4" />
              {folderCount} folders
            </span>

            <span className="flex items-center gap-1.5">
              <File className="size-4" />
              {fileCount} files
            </span>

            <span className="flex items-center gap-1.5">
              <HardDrive className="size-4" />
              {formatBytes(totalSize)}
            </span>
          </div>
        </div>
      </div>

      {/* File table */}

      <div className="bg-card overflow-x-auto rounded-xl border">
        {isLoading || (isFetching && files.length === 0) ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-3 p-10">
            <AlertCircle className="text-destructive size-8" />

            <p className="text-sm">Unable to retrieve bucket files</p>

            <Button variant="outline" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        ) : filteredFiles.length === 0 ? (
          <div className="flex flex-col items-center gap-3 p-12">
            <FolderOpen className="text-muted-foreground size-12" />

            <p className="text-muted-foreground text-sm">
              {search ? 'No matching files' : 'This folder is empty'}
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>

                <TableHead>Type</TableHead>

                <TableHead>Size</TableHead>

                <TableHead>Uploaded At</TableHead>

                <TableHead className="w-16">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {filteredFiles.map((file) => {
                const directory = isDirectory(file.type);

                return (
                  <TableRow key={file.path}>
                    <TableCell>
                      {directory ? (
                        <button
                          onClick={() => navigateTo(file.path)}
                          className="hover:text-primary flex items-center gap-3
                            font-medium"
                        >
                          <Folder
                            className="size-5 shrink-0 fill-amber-500/20
                              text-amber-500"
                          />

                          {getFileName(file.path)}
                        </button>
                      ) : (
                        <div className="flex items-center gap-3">
                          <File
                            className="text-muted-foreground size-5 shrink-0"
                          />

                          <span className="max-w-80 truncate">
                            {getFileName(file.path)}
                          </span>
                        </div>
                      )}
                    </TableCell>

                    <TableCell className="text-muted-foreground text-xs">
                      {directory ? 'Folder' : file.contentType || 'File'}
                    </TableCell>

                    <TableCell>
                      {directory ? '—' : formatBytes(file.size)}
                    </TableCell>

                    <TableCell
                      className="text-muted-foreground text-xs
                        whitespace-nowrap"
                    >
                      {file.uploadedAt ? formatDate(file.uploadedAt) : '—'}
                    </TableCell>

                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Copy path"
                        onClick={() => copyFilePath(file.path)}
                      >
                        <Copy className="size-4" />
                      </Button>
                      {!directory && <Button variant="ghost" size="icon" title="Download in Hub" aria-label="Download file" asChild><a href={bucketWeb + '/resolve/' + file.path.split('/').map(encodeURIComponent).join('/') + '?download=true'} target="_blank" rel="noreferrer"><Download className="size-4" /></a></Button>}
                      {!directory && <Button variant="ghost" size="icon" className="text-destructive" aria-label={`Delete ${file.path}`} disabled={removing.isLoading} onClick={() => { setDeletePath(file.path); setConfirmation(''); }}><Trash2 className="size-4" /></Button>}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>
      <Dialog open={deletePath !== null} onOpenChange={v => { if (!v && !removing.isLoading) setDeletePath(null); }}>
        <DialogContent><DialogHeader><DialogTitle>Delete bucket file</DialogTitle><DialogDescription>Permanent deletion of {deletePath}. Type the complete file path to confirm.</DialogDescription></DialogHeader>
          <Input aria-label="Confirm file path" value={confirmation} onChange={e => setConfirmation(e.target.value)} />
          <DialogFooter><Button variant="outline" disabled={removing.isLoading} onClick={() => setDeletePath(null)}>Cancel</Button><Button variant="destructive" disabled={removing.isLoading || confirmation !== deletePath} onClick={() => void deleteFile()}>{removing.isLoading && <Loader2 className="size-4 animate-spin" />} Delete file</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BucketFileExplorer;
