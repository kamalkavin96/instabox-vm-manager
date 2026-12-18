import { useMemo, useState } from 'react';
import {
  ArrowUp, ChevronRight, File as FileIcon, Folder, FolderOpen, HardDrive, Home,
  RefreshCw, Search, Copy, AlertCircle, Trash2, Loader2, ExternalLink, Download, Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useRemoveHfFileMutation, errorMessage, hubLink } from '../../shared/hubManagementApi';
import { reportReceipt } from '../../shared/ResourceActions';
import { useAvailablePanelHeight } from '../../shared/useAvailablePanelHeight';
import {
  useGetHuggingFaceBucketFilesQuery,
  useGetHuggingFaceBucketFileLinkMutation,
  useUploadHuggingFaceBucketFileMutation,
} from '../api/huggingFaceBucketApi';
import type { HuggingFaceBucketIdentifier } from '../types/bucket.types';
import { formatBytes, formatDate, getFileName, isDirectory } from '../utils/bucket.utils';

interface Props {
  identifier: HuggingFaceBucketIdentifier;
  bucketUri: string;
}

const MAX_UPLOAD_BYTES = 64 * 1024 * 1024;
const EMPTY_FILES: never[] = [];
// Only remove trailing separators from directory keys; don't decode or trim filenames.
const folderPath = (path: string) => path.replace(/\/+$/, '');
const validKey = (key: string) => key.length > 0 && key.length <= 4096 &&
  !/[\x00-\x1f\x7f-\x9f]/.test(key) &&
  key.split('/').every(part => part !== '' && part !== '.' && part !== '..');

export default function BucketFileExplorer({ identifier, bucketUri }: Props) {
  const { ref: panelRef, height } = useAvailablePanelHeight(300);
  const [prefix, setPrefix] = useState('');
  const [search, setSearch] = useState('');
  const [deletePath, setDeletePath] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [destination, setDestination] = useState('');
  const [replaceConfirmed, setReplaceConfirmed] = useState(false);
  const [linkBusy, setLinkBusy] = useState<string | null>(null);
  const bucketWeb = hubLink({ kind: 'buckets', accountId: identifier.accountId, owner: identifier.owner, name: identifier.bucketName });

  const [remove, removing] = useRemoveHfFileMutation();
  const [upload, uploading] = useUploadHuggingFaceBucketFileMutation();
  const [resolveFile, linkMutation] = useGetHuggingFaceBucketFileLinkMutation();

  const { currentData, isLoading, isFetching, isError, error, refetch } =
    useGetHuggingFaceBucketFilesQuery({ ...identifier, prefix, recursive: false }, {
      refetchOnMountOrArgChange: 10,
    });
  const files = currentData ?? EMPTY_FILES;
  const breadcrumbs = prefix ? prefix.split('/') : [];
  const busy = uploading.isLoading || removing.isLoading;
  const navigateTo = (path: string) => {
    if (busy) return;
    setPrefix(folderPath(path));
    setSearch('');
  };
  const filteredFiles = useMemo(() => {
    const query = search.trim().toLowerCase();
    return files.filter(file => getFileName(file.path).toLowerCase().includes(query))
      .sort((a, b) => Number(isDirectory(b.type)) - Number(isDirectory(a.type)) ||
        getFileName(a.path).localeCompare(getFileName(b.path), undefined, { numeric: true }));
  }, [files, search]);
  const fileCount = files.filter(file => !isDirectory(file.type)).length;
  const totalSize = files.reduce((sum, file) => sum + (isDirectory(file.type) ? 0 : file.size ?? 0), 0);

  const copyPath = async (path: string) => {
    try {
      await navigator.clipboard.writeText(`${bucketUri}/${path}`);
      toast.success('Path copied');
    } catch { toast.error('Unable to copy path'); }
  };

  // The backend exchanges the account's token for a short-lived file URL.
  // Download goes directly from the provider to the browser (no large Blob in Redux/JS).
  // Reserve a window synchronously so asynchronous link resolution isn't blocked.
  const accessFile = async (path: string, download: boolean) => {
    if (linkBusy) return;
    const popup = download ? null : window.open('about:blank', '_blank');
    if (!download && !popup) {
      toast.error('Allow pop-ups to open a file, or use Download.');
      return;
    }
    if (popup) popup.opener = null;
    setLinkBusy(path);
    try {
      const { url } = await resolveFile({ ...identifier, path, download }).unwrap();
      const target = new URL(url);
      if (target.protocol !== 'https:') throw new Error('Invalid download URL');
      if (popup) popup.location.replace(target.href);
      else {
        const anchor = document.createElement('a');
        anchor.href = target.href;
        anchor.download = getFileName(path);
        anchor.referrerPolicy = 'no-referrer';
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
      }
    } catch (err) {
      popup?.close();
      toast.error(errorMessage(err));
    } finally {
      // Do not leave the short-lived link in the mutation cache.
      linkMutation.reset();
      setLinkBusy(null);
    }
  };

  const openUpload = () => {
    setUploadFile(null);
    setDestination('');
    setReplaceConfirmed(false);
    setUploadOpen(true);
  };
  const targetPath = prefix ? `${prefix}/${destination}` : destination;
  const canUpload = !!uploadFile && uploadFile.size <= MAX_UPLOAD_BYTES &&
    validKey(destination) && validKey(targetPath) && replaceConfirmed && !busy;
  const submitUpload = async () => {
    if (!canUpload || !uploadFile) return;
    try {
      await upload({ ...identifier, path: targetPath, file: uploadFile }).unwrap();
      setUploadOpen(false);
      setUploadFile(null);
      toast.success('File uploaded. Refresh again if the new file is not yet visible.');
      void refetch();
    } catch (err) {
      if (typeof err === 'object' && err && 'status' in err && err.status === 413)
        toast.error('Upload exceeds the backend multipart size limit (maximum 64 MiB).');
      else toast.error(errorMessage(err));
    }
  };

  const deleteFile = async () => {
    if (!deletePath || confirmation !== deletePath || busy) return;
    try {
      const receipt = await remove({ kind: 'buckets', accountId: identifier.accountId, owner: identifier.owner, name: identifier.bucketName, path: deletePath }).unwrap();
      reportReceipt(receipt, 'File deleted');
      setDeletePath(null);
      void refetch();
    } catch (err) { toast.error(errorMessage(err)); }
  };

  return (
    <div ref={panelRef} style={{ height: height ?? 'min(60dvh, 640px)' }} className="flex min-w-0 min-h-0 flex-col gap-3 overflow-hidden">
      <div className="shrink-0 rounded-lg border bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <Button size="icon" variant="outline" disabled={!prefix || busy} onClick={() => navigateTo(breadcrumbs.slice(0, -1).join('/'))} aria-label="Parent folder" title="Parent folder"><ArrowUp className="size-4" /></Button>
          <Button size="icon" variant="outline" disabled={!prefix || busy} onClick={() => navigateTo('')} aria-label="Root folder" title="Root folder"><Home className="size-4" /></Button>
          <nav aria-label="Bucket folder" className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto whitespace-nowrap text-sm">
            <button disabled={busy} onClick={() => navigateTo('')} className="shrink-0 font-medium hover:text-primary">Root</button>
            {breadcrumbs.map((part, index) => (
              <span key={index} className="flex shrink-0 items-center gap-1">
                <ChevronRight className="size-4 text-muted-foreground" />
                <button disabled={busy} onClick={() => navigateTo(breadcrumbs.slice(0, index + 1).join('/'))} className={index === breadcrumbs.length - 1 ? 'font-semibold' : 'hover:text-primary'}>{part}</button>
              </span>
            ))}
          </nav>
          <Button size="sm" disabled={busy} onClick={openUpload} className="whitespace-nowrap"><Upload className="size-4" /> Upload file</Button>
          <Button size="icon" variant="outline" disabled={isFetching || busy} onClick={() => void refetch()} title="Refresh files" aria-label="Refresh files"><RefreshCw className={`size-4 ${isFetching ? 'animate-spin' : ''}`} /></Button>
          <Button size="icon" variant="outline" asChild title="Open bucket in Hub"><a href={bucketWeb} target="_blank" rel="noreferrer" aria-label="Open bucket in Hub"><ExternalLink className="size-4" /></a></Button>
        </div>
        <div className="flex flex-col gap-3 p-3 md:flex-row md:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search current folder..." className="pl-9" />
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><Folder className="size-4" />{files.length - fileCount} folders</span>
            <span className="flex items-center gap-1.5"><FileIcon className="size-4" />{fileCount} files</span>
            <span className="flex items-center gap-1.5"><HardDrive className="size-4" />{formatBytes(totalSize)}</span>
          </div>
        </div>
      </div>
      {isError && <div role="alert" className="flex shrink-0 flex-wrap items-center gap-3 rounded-lg border p-3 text-sm">
        <AlertCircle className="size-5 shrink-0 text-destructive" />
        <div className="min-w-0 flex-1"><p className="font-medium">Unable to retrieve {prefix || 'root'}.</p><p className="break-words text-muted-foreground">{errorMessage(error)}</p></div>
        <Button size="sm" variant="outline" disabled={isFetching} onClick={() => void refetch()}>Retry</Button>
      </div>}
      <div className="min-h-0 flex-1 overflow-auto overscroll-contain rounded-lg border bg-card" tabIndex={0} aria-label="Bucket files">
        {(isLoading || isFetching) && !currentData ? (
          <div className="space-y-2 p-4">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
        ) : isError && !currentData ? null : filteredFiles.length === 0 ? (
          <div className="flex flex-col items-center gap-3 p-10 text-muted-foreground"><FolderOpen className="size-10" /><p className="text-sm">{search ? 'No matching files' : 'This folder is empty'}</p></div>
        ) : (
          <table className="w-full caption-bottom text-sm">
            <TableHeader className="sticky top-0 z-10 bg-card"><TableRow><TableHead>Name</TableHead><TableHead>Type</TableHead><TableHead>Size</TableHead><TableHead>Uploaded at</TableHead><TableHead className="w-36 text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {filteredFiles.map(file => {
                const directory = isDirectory(file.type);
                const opening = linkBusy === file.path;
                return <TableRow key={`${directory ? 'folder' : 'file'}:${file.path}`}>
                  <TableCell>
                    <button type="button" disabled={directory ? busy : !!linkBusy} onClick={() => directory ? navigateTo(file.path) : void accessFile(file.path, false)} className="flex max-w-[26rem] min-w-0 items-center gap-2 text-left font-medium hover:text-primary" title={file.path}>
                      {directory ? <Folder className="size-5 shrink-0 fill-amber-500/20 text-amber-500" /> : <FileIcon className="size-5 shrink-0 text-muted-foreground" />}
                      <span className="truncate">{getFileName(file.path)}</span>
                      {opening && <Loader2 className="size-3 shrink-0 animate-spin" />}
                    </button>
                  </TableCell>
                  <TableCell className="max-w-36 truncate text-xs text-muted-foreground">{directory ? 'Folder' : file.contentType || 'File'}</TableCell>
                  <TableCell className="whitespace-nowrap">{directory ? '—' : formatBytes(file.size)}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{file.uploadedAt ? formatDate(file.uploadedAt) : '—'}</TableCell>
                  <TableCell><div className="flex justify-end whitespace-nowrap">
                    <Button size="icon" variant="ghost" title="Copy path" aria-label="Copy path" onClick={() => void copyPath(file.path)}><Copy className="size-4" /></Button>
                    {!directory && <>
                      <Button size="icon" variant="ghost" title="Open file" aria-label="Open file" disabled={!!linkBusy} onClick={() => void accessFile(file.path, false)}><ExternalLink className="size-4" /></Button>
                      <Button size="icon" variant="ghost" title="Download file" aria-label="Download file" disabled={!!linkBusy} onClick={() => void accessFile(file.path, true)}>{opening ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}</Button>
                      <Button size="icon" variant="ghost" className="text-destructive" title="Delete file" aria-label="Delete file" disabled={busy || isError} onClick={() => { setDeletePath(file.path); setConfirmation(''); }}><Trash2 className="size-4" /></Button>
                    </>}
                  </div></TableCell>
                </TableRow>;
              })}
            </TableBody>
          </table>
        )}
      </div>
      <Dialog open={uploadOpen} onOpenChange={open => { if (!uploading.isLoading) setUploadOpen(open); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Upload bucket file</DialogTitle><DialogDescription>Upload into {prefix || 'Root'}. To create a nested folder, include it in the destination path. Maximum file size: 64 MiB.</DialogDescription></DialogHeader>
          <div className="space-y-3 min-w-0">
            <label className="block space-y-1 text-sm">Choose file
              <Input type="file" disabled={uploading.isLoading} onChange={e => {
                const file = e.target.files?.[0] ?? null;
                setUploadFile(file);
                setDestination(file?.name ?? '');
                setReplaceConfirmed(false);
              }} />
            </label>
            {uploadFile && <p className="text-xs text-muted-foreground">{formatBytes(uploadFile.size)}</p>}
            {uploadFile && uploadFile.size > MAX_UPLOAD_BYTES && <p className="text-xs text-destructive">The selected file exceeds 64 MiB.</p>}
            <label className="block space-y-1 text-sm">Destination relative to current folder
              <Input disabled={uploading.isLoading} value={destination} onChange={e => { setDestination(e.target.value); setReplaceConfirmed(false); }} placeholder="folder/file.txt" />
            </label>
            <p className="break-all text-xs text-muted-foreground">Bucket path: {targetPath || '—'}</p>
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={replaceConfirmed} disabled={uploading.isLoading} onChange={e => setReplaceConfirmed(e.target.checked)} className="mt-1" /> I understand an existing file with this path will be replaced.</label>
            {uploading.isLoading && <p role="status" className="text-xs text-muted-foreground">Uploading and committing to Hugging Face. This may take a few minutes.</p>}
          </div>
          <DialogFooter><Button variant="outline" disabled={uploading.isLoading} onClick={() => setUploadOpen(false)}>Cancel</Button><Button disabled={!canUpload} onClick={() => void submitUpload()}>{uploading.isLoading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} Upload</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={deletePath !== null} onOpenChange={open => { if (!open && !removing.isLoading) setDeletePath(null); }}>
        <DialogContent><DialogHeader><DialogTitle>Delete bucket file</DialogTitle><DialogDescription>Permanent deletion of {deletePath}. Type the complete file path to confirm.</DialogDescription></DialogHeader>
          <Input aria-label="Confirm file path" value={confirmation} onChange={e => setConfirmation(e.target.value)} />
          <DialogFooter><Button variant="outline" disabled={removing.isLoading} onClick={() => setDeletePath(null)}>Cancel</Button><Button variant="destructive" disabled={busy || confirmation !== deletePath} onClick={() => void deleteFile()}>{removing.isLoading && <Loader2 className="size-4 animate-spin" />} Delete file</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
