import { useRef, useState } from 'react';

import {
  Folder,
  FolderPlus,
  File,
  Upload,
  Download,
  Pencil,
  Trash2,
  RefreshCw,
  ChevronRight,
  ArchiveRestore,
  ArrowLeft,
  ArrowRight,
  Grid2X2,
  List,
  Info,
} from 'lucide-react';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';

import { Input } from '@/components/ui/input';

import { Skeleton } from '@/components/ui/skeleton';

import { Badge } from '@/components/ui/badge';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import {
  useGetOracleObjectsQuery,
  useGetOracleObjectMetadataQuery,
  useUploadOracleObjectMutation,
  useCreateOracleFolderMutation,
  useRenameOracleObjectMutation,
  useDeleteOracleObjectMutation,
  useRestoreOracleObjectMutation,
} from '../api/oracleObjectStorageApi';

import { formatBytes, getDownloadUrl } from '../utils/storage.utils';

import {
  formatDate,
  getErrorMessage,
} from '../../tenancies/utils/tenancy.utils';

interface Props {
  bucketId: number;

  readOnly?: boolean;
}

type Action =
  | { type: 'folder' }
  | { type: 'rename'; name: string }
  | { type: 'delete'; name: string }
  | { type: 'restore'; name: string };

export default function ObjectExplorer({
  bucketId,

  readOnly = false,
}: Props) {
  const [prefix, setPrefix] = useState('');

  const [search, setSearch] = useState('');
  const [grid, setGrid] = useState(false);
  const [metadataName,setMetadataName] = useState('');
  const metadata = useGetOracleObjectMetadataQuery({id:bucketId,objectName:metadataName},{skip:!metadataName});
  const [selectedObjects, setSelectedObjects] = useState<string[]>([]);
  const [batch, setBatch] = useState('');
  const [drag, setDrag] = useState(false);

  const [pages, setPages] = useState<(string | undefined)[]>([undefined]);

  const [action, setAction] = useState<Action | null>(null);

  const [value, setValue] = useState('');

  const fileInput = useRef<HTMLInputElement>(null);

  const query = useGetOracleObjectsQuery({
    id: bucketId,

    prefix,

    start: pages[pages.length - 1],

    recursive: false,

    limit: 100,
  });

  const [upload, uploadState] = useUploadOracleObjectMutation();

  const [createFolder, folderState] = useCreateOracleFolderMutation();

  const [rename, renameState] = useRenameOracleObjectMutation();

  const [remove, deleteState] = useDeleteOracleObjectMutation();

  const [restore, restoreState] = useRestoreOracleObjectMutation();

  const busy =
    Boolean(batch) || uploadState.isLoading ||
    folderState.isLoading ||
    renameState.isLoading ||
    deleteState.isLoading ||
    restoreState.isLoading;

  const folders = query.currentData?.prefixes ?? [];

  const objects = query.currentData?.objects ?? [];

  const breadcrumbs = prefix.split('/').filter(Boolean);

  function navigateFolder(next: string) {
    setPrefix(next);
    setSelectedObjects([]);

    setPages([undefined]);

    setSearch('');
  }

  function openAction(next: Action) {
    setAction(next);

    setValue(
      next.type === 'rename'
        ? next.name.slice(prefix.length)
        : next.type === 'restore'
          ? '24'
          : ''
    );
  }

  async function uploadFiles(files: FileList | null) {
    if (!files || readOnly || busy) return;

    const selected = Array.from(files);

    let success = 0;

    for (const [index,file] of selected.entries()) {
      setBatch('Uploading '+(index+1)+'/'+selected.length+': '+file.name);
      if (file.size > 500 * 1024 * 1024) {
        toast.error(`${file.name} exceeds 500 MB`);

        continue;
      }

      try {
        await upload({
          id: bucketId,

          objectName: `${prefix}${file.name}`,

          file,

          overwrite: false,
        }).unwrap();

        success++;
      } catch (error) {
        toast.error(getErrorMessage(error, `Upload failed: ${file.name}`));
      }
    }

    setBatch('');
    if (success > 0) {
      toast.success(`${success} files uploaded`);
    }

    if (fileInput.current) {
      fileInput.current.value = '';
    }
  }

  async function deleteSelected() {
    if (busy || readOnly || !selectedObjects.length || !window.confirm('Permanently delete '+selectedObjects.length+' selected objects?')) return;
    let count=0;
    const failed:string[]=[];
    for(const objectName of selectedObjects){
      setBatch('Deleting '+(++count)+'/'+selectedObjects.length);
      try { await remove({id:bucketId,objectName}).unwrap(); } catch(error) {failed.push(objectName);toast.error(getErrorMessage(error,'Delete failed: '+objectName));}
    }
    setSelectedObjects(failed);setBatch('');void query.refetch();
  }
  async function submitAction() {
    if (!action || busy || readOnly) return;

    try {
      switch (action.type) {
        case 'folder':
          if (!value.trim() || value.includes('/')) return;

          await createFolder({
            id: bucketId,

            folderName: `${prefix}${value.trim()}`,
          }).unwrap();

          break;

        case 'rename':
          if (!value.trim() || value.includes('/')) return;

          await rename({
            id: bucketId,

            oldName: action.name,

            newName: `${prefix}${value.trim()}`,
          }).unwrap();

          break;

        case 'delete':
          if (value !== action.name) return;

          await remove({
            id: bucketId,

            objectName: action.name,
          }).unwrap();

          break;

        case 'restore':
          await restore({
            id: bucketId,

            objectName: action.name,

            hours: Number(value),
          }).unwrap();

          break;
      }

      toast.success('Operation submitted successfully');

      setAction(null);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Object operation failed'));
    }
  }

  return (
    <div className={'space-y-3 rounded-md '+(drag?'ring-2 ring-primary':'')}
      onDragOver={e=>{if(!readOnly){e.preventDefault();setDrag(true);}}}
      onDragLeave={()=>setDrag(false)}
      onDrop={e=>{if(!readOnly){e.preventDefault();setDrag(false);void uploadFiles(e.dataTransfer.files);}}}>
      <div className="flex flex-wrap items-center gap-1 text-sm">
        <Button
          variant="ghost"

          size="sm"

          onClick={() => navigateFolder('')}
        >
          Root
        </Button>

        {breadcrumbs.map((part, index) => (
          <div
            key={`${part}-${index}`}

            className="flex items-center"
          >
            <ChevronRight className="text-muted-foreground size-4" />

            <Button
              variant="ghost"

              size="sm"

              onClick={() =>
                navigateFolder(
                  breadcrumbs

                    .slice(0, index + 1)

                    .join('/') + '/'
                )
              }
            >
              {part}
            </Button>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button size="icon-sm" variant={grid?'secondary':'ghost'} aria-label="Grid view" onClick={()=>setGrid(true)}><Grid2X2 className="size-4"/></Button>
        <Button size="icon-sm" variant={!grid?'secondary':'ghost'} aria-label="List view" onClick={()=>setGrid(false)}><List className="size-4"/></Button>
        {!readOnly&&selectedObjects.length>0&&<Button size="sm" variant="destructive" disabled={busy} onClick={()=>void deleteSelected()}>Delete {selectedObjects.length}</Button>}
        {batch&&<span className="text-xs text-muted-foreground">{batch}</span>}
        <Input
          className="max-w-xs"

          placeholder="Search current page..."

          value={search}

          onChange={(event) => setSearch(event.target.value)}
        />

        <input
          ref={fileInput}

          type="file"

          multiple

          hidden

          onChange={(event) => void uploadFiles(event.target.files)}
        />

        <Button
          disabled={busy || readOnly}

          onClick={() => fileInput.current?.click()}
        >
          <Upload className="size-4" />

          {uploadState.isLoading ? 'Uploading...' : 'Upload Files'}
        </Button>

        <Button
          variant="outline"

          disabled={busy || readOnly}

          onClick={() => openAction({ type: 'folder' })}
        >
          <FolderPlus className="size-4" />
          New Folder
        </Button>

        <Button
          variant="outline"

          disabled={query.isFetching}

          onClick={() => void query.refetch()}
        >
          <RefreshCw
            className={`size-4 ${query.isFetching ? 'animate-spin' : ''}`}
          />
          Refresh
        </Button>
      </div>

      {query.isFetching && !query.currentData ? (
        <Skeleton className="h-64" />
      ) : query.isError ? (
        <p className="text-destructive">Unable to load objects.</p>
      ) : (
        <div className={'overflow-auto rounded-lg border '+(grid?'oracle-object-grid':'')}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>

                <TableHead>Size</TableHead>

                <TableHead>Storage Tier</TableHead>

                <TableHead>Modified</TableHead>

                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {folders
                .filter((folder) =>
                  folder
                    .toLowerCase()

                    .includes(search.toLowerCase())
                )
                .map((folder) => (
                  <TableRow key={`folder:${folder}`}>
                    <TableCell>
                      <button
                        className="flex items-center gap-2 font-medium
                          hover:underline"

                        onClick={() => navigateFolder(folder)}
                      >
                        <Folder className="size-5 text-amber-500" />

                        {folder.slice(prefix.length)}
                      </button>
                    </TableCell>

                    <TableCell>—</TableCell>

                    <TableCell>Folder</TableCell>

                    <TableCell>—</TableCell>

                    <TableCell />
                  </TableRow>
                ))}

              {objects
                .filter(
                  (object) =>
                    object.name !== prefix &&
                    object.name
                      .toLowerCase()

                      .includes(search.toLowerCase())
                )
                .map((object) => (
                  <TableRow key={object.name}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {!readOnly&&<input type="checkbox" aria-label={'Select '+object.name} checked={selectedObjects.includes(object.name)} disabled={busy} onChange={e=>setSelectedObjects(old=>e.target.checked?[...old,object.name]:old.filter(x=>x!==object.name))}/>}
                        <File className="size-4 shrink-0" />

                        <span className="break-all">
                          {object.name.slice(prefix.length)}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell>{formatBytes(object.size)}</TableCell>

                    <TableCell>
                      <Badge variant="outline">
                        {object.storageTier ?? 'Standard'}
                      </Badge>
                    </TableCell>

                    <TableCell>{formatDate(object.timeModified)}</TableCell>

                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button size="icon-sm" variant="ghost" aria-label="Object metadata" onClick={()=>setMetadataName(object.name)}><Info className="size-4"/></Button>
                        {object.archivalState === 'Archived' ? (
                          <Button
                            size="icon"

                            variant="ghost"

                            title="Restore archived object"

                            disabled={busy || readOnly}

                            onClick={() =>
                              openAction({
                                type: 'restore',

                                name: object.name,
                              })
                            }
                          >
                            <ArchiveRestore className="size-4" />
                          </Button>
                        ) : (
                          <Button
                            asChild

                            variant="ghost"

                            size="icon"
                          >
                            <a
                              href={getDownloadUrl(
                                bucketId,

                                object.name
                              )}

                              title="Download"
                            >
                              <Download className="size-4" />
                            </a>
                          </Button>
                        )}

                        <Button
                          size="icon"

                          variant="ghost"

                          title="Rename"

                          disabled={busy || readOnly}

                          onClick={() =>
                            openAction({
                              type: 'rename',

                              name: object.name,
                            })
                          }
                        >
                          <Pencil className="size-4" />
                        </Button>

                        <Button
                          size="icon"

                          variant="ghost"

                          title="Delete"

                          disabled={busy || readOnly}

                          onClick={() =>
                            openAction({
                              type: 'delete',

                              name: object.name,
                            })
                          }
                        >
                          <Trash2 className="text-destructive size-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>

          {folders.length === 0 && objects.length === 0 && (
            <div className="text-muted-foreground p-12 text-center">
              This folder is empty.
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-between">
        <p className="text-muted-foreground text-sm">Page {pages.length}</p>

        <div className="flex gap-2">
          <Button
            variant="outline"

            disabled={pages.length === 1 || query.isFetching}

            onClick={() => {setSelectedObjects([]);setPages((previous) => previous.slice(0, -1));}}
          >
            <ArrowLeft className="size-4" />
            Previous
          </Button>

          <Button
            variant="outline"

            disabled={!query.currentData?.nextStartWith || query.isFetching}

            onClick={() => {
              setSelectedObjects([]);
              const next = query.currentData?.nextStartWith;

              if (next) {
                setPages((previous) => [...previous, next]);
              }
            }}
          >
            Next
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </div>

      {metadataName&&<Dialog open onOpenChange={open=>{if(!open)setMetadataName('');}}><DialogContent><DialogHeader><DialogTitle>Object metadata</DialogTitle><DialogDescription className="break-all">{metadataName}</DialogDescription></DialogHeader>{metadata.isFetching?<p className="text-sm">Loading metadata…</p>:metadata.isError?<p className="text-sm text-destructive">Metadata unavailable.</p>:<pre className="max-h-[60vh] overflow-auto whitespace-pre-wrap break-all rounded border p-3 text-xs">{JSON.stringify(metadata.currentData??{},null,2)}</pre>}</DialogContent></Dialog>}
      <Dialog
        open={action !== null}

        onOpenChange={(open) => {
          if (!open && !busy) setAction(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="capitalize">
              {action?.type} Object
            </DialogTitle>

            <DialogDescription>
              {action && 'name' in action ? action.name : 'Create a new folder'}
            </DialogDescription>
          </DialogHeader>

          {action?.type === 'delete' && (
            <p className="text-destructive text-sm">
              Type the full object name to confirm deletion.
            </p>
          )}

          {action?.type === 'restore' && (
            <p className="text-muted-foreground text-sm">
              Enter restoration duration in hours. Archive retrieval may incur
              charges.
            </p>
          )}

          <Input
            type={action?.type === 'restore' ? 'number' : 'text'}

            value={value}

            onChange={(event) => setValue(event.target.value)}
          />

          <DialogFooter>
            <Button
              variant="outline"

              disabled={busy}

              onClick={() => setAction(null)}
            >
              Cancel
            </Button>

            <Button
              variant={action?.type === 'delete' ? 'destructive' : 'default'}

              disabled={
                busy ||
                !value.trim() ||
                (action?.type === 'delete' && value !== action.name) ||
                (action?.type === 'restore' &&
                  (!Number.isInteger(Number(value)) ||
                    Number(value) < 1 ||
                    Number(value) > 240))
              }

              onClick={() => void submitAction()}
            >
              {busy ? 'Processing...' : 'Confirm'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
