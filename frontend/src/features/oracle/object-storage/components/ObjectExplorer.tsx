import { useRef, useState } from "react";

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

} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { Input } from "@/components/ui/input";

import { Skeleton } from "@/components/ui/skeleton";

import { Badge } from "@/components/ui/badge";

import {

    Dialog,

    DialogContent,

    DialogHeader,

    DialogTitle,

    DialogDescription,

    DialogFooter,

} from "@/components/ui/dialog";

import {

    Table,

    TableBody,

    TableCell,

    TableHead,

    TableHeader,

    TableRow,

} from "@/components/ui/table";

import {

    useGetOracleObjectsQuery,

    useUploadOracleObjectMutation,

    useCreateOracleFolderMutation,

    useRenameOracleObjectMutation,

    useDeleteOracleObjectMutation,

    useRestoreOracleObjectMutation,

} from "../api/oracleObjectStorageApi";

import {

    formatBytes,

    getDownloadUrl,

} from "../utils/storage.utils";

import {

    formatDate,

    getErrorMessage,

} from "../../tenancies/utils/tenancy.utils";

interface Props {

    bucketId: number;

    readOnly?: boolean;
}

type Action =

    | { type: "folder" }

    | { type: "rename"; name: string }

    | { type: "delete"; name: string }

    | { type: "restore"; name: string };

export default function ObjectExplorer({

    bucketId,

    readOnly = false,

}: Props) {

    const [prefix, setPrefix] = useState("");

    const [search, setSearch] = useState("");

    const [pages, setPages] = useState<(string | undefined)[]>([

        undefined,

    ]);

    const [action, setAction] =
        useState<Action | null>(null);

    const [value, setValue] = useState("");

    const fileInput = useRef<HTMLInputElement>(null);

    const query = useGetOracleObjectsQuery({

        id: bucketId,

        prefix,

        start: pages[pages.length - 1],

        recursive: false,

        limit: 100,

    });

    const [upload, uploadState] =
        useUploadOracleObjectMutation();

    const [createFolder, folderState] =
        useCreateOracleFolderMutation();

    const [rename, renameState] =
        useRenameOracleObjectMutation();

    const [remove, deleteState] =
        useDeleteOracleObjectMutation();

    const [restore, restoreState] =
        useRestoreOracleObjectMutation();

    const busy =

        uploadState.isLoading ||

        folderState.isLoading ||

        renameState.isLoading ||

        deleteState.isLoading ||

        restoreState.isLoading;

    const folders = query.currentData?.prefixes ?? [];

    const objects = query.currentData?.objects ?? [];

    const breadcrumbs = prefix.split("/").filter(Boolean);

    function navigateFolder(next: string) {

        setPrefix(next);

        setPages([undefined]);

        setSearch("");
    }

    function openAction(next: Action) {

        setAction(next);

        setValue(

            next.type === "rename"

                ? next.name.slice(prefix.length)

                : next.type === "restore"

                    ? "24"

                    : "",

        );
    }

    async function uploadFiles(files: FileList | null) {

        if (!files || readOnly) return;

        const selected = Array.from(files);

        let success = 0;

        for (const file of selected) {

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

                toast.error(

                    getErrorMessage(error, `Upload failed: ${file.name}`),

                );
            }
        }

        if (success > 0) {

            toast.success(`${success} files uploaded`);
        }

        if (fileInput.current) {

            fileInput.current.value = "";
        }
    }

    async function submitAction() {

        if (!action || busy || readOnly) return;

        try {

            switch (action.type) {

                case "folder":

                    if (!value.trim() || value.includes("/")) return;

                    await createFolder({

                        id: bucketId,

                        folderName: `${prefix}${value.trim()}`,

                    }).unwrap();

                    break;

                case "rename":

                    if (!value.trim() || value.includes("/")) return;

                    await rename({

                        id: bucketId,

                        oldName: action.name,

                        newName: `${prefix}${value.trim()}`,

                    }).unwrap();

                    break;

                case "delete":

                    if (value !== action.name) return;

                    await remove({

                        id: bucketId,

                        objectName: action.name,

                    }).unwrap();

                    break;

                case "restore":

                    await restore({

                        id: bucketId,

                        objectName: action.name,

                        hours: Number(value),

                    }).unwrap();

                    break;
            }

            toast.success("Operation submitted successfully");

            setAction(null);

        } catch (error) {

            toast.error(

                getErrorMessage(error, "Object operation failed"),

            );
        }
    }

    return (

        <div className="space-y-4">

            <div className="flex flex-wrap items-center gap-1 text-sm">

                <Button

                    variant="ghost"

                    size="sm"

                    onClick={() => navigateFolder("")}

                >

                    Root

                </Button>

                {breadcrumbs.map((part, index) => (

                    <div

                        key={`${part}-${index}`}

                        className="flex items-center"

                    >

                        <ChevronRight className="size-4 text-muted-foreground" />

                        <Button

                            variant="ghost"

                            size="sm"

                            onClick={() => navigateFolder(

                                breadcrumbs

                                    .slice(0, index + 1)

                                    .join("/") + "/",

                            )}

                        >

                            {part}

                        </Button>

                    </div>

                ))}

            </div>

            <div className="flex flex-wrap items-center gap-2">

                <Input

                    className="max-w-xs"

                    placeholder="Search current page..."

                    value={search}

                    onChange={event =>

                        setSearch(event.target.value)

                    }

                />

                <input

                    ref={fileInput}

                    type="file"

                    multiple

                    hidden

                    onChange={event =>

                        void uploadFiles(event.target.files)

                    }

                />

                <Button

                    disabled={busy || readOnly}

                    onClick={() => fileInput.current?.click()}

                >

                    <Upload className="size-4" />

                    {uploadState.isLoading

                        ? "Uploading..."

                        : "Upload Files"}

                </Button>

                <Button

                    variant="outline"

                    disabled={busy || readOnly}

                    onClick={() => openAction({ type: "folder" })}

                >

                    <FolderPlus className="size-4" />

                    New Folder

                </Button>

                <Button

                    variant="outline"

                    disabled={query.isFetching}

                    onClick={() => void query.refetch()}

                >

                    <RefreshCw className={`size-4 ${

                        query.isFetching ? "animate-spin" : ""

                    }`} />

                    Refresh

                </Button>

            </div>

            {query.isFetching && !query.currentData ? (

                <Skeleton className="h-64" />

            ) : query.isError ? (

                <p className="text-destructive">

                    Unable to load objects.

                </p>

            ) : (

                <div className="overflow-auto rounded-lg border">

                    <Table>

                        <TableHeader>

                            <TableRow>

                                <TableHead>Name</TableHead>

                                <TableHead>Size</TableHead>

                                <TableHead>Storage Tier</TableHead>

                                <TableHead>Modified</TableHead>

                                <TableHead className="text-right">

                                    Actions

                                </TableHead>

                            </TableRow>

                        </TableHeader>

                        <TableBody>

                            {folders.filter(folder =>

                                folder.toLowerCase()

                                    .includes(search.toLowerCase()),

                            ).map(folder => (

                                <TableRow key={`folder:${folder}`}>

                                    <TableCell>

                                        <button

                                            className="flex items-center gap-2 font-medium hover:underline"

                                            onClick={() =>

                                                navigateFolder(folder)

                                            }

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

                            {objects.filter(object =>

                                object.name !== prefix &&

                                object.name.toLowerCase()

                                    .includes(search.toLowerCase()),

                            ).map(object => (

                                <TableRow key={object.name}>

                                    <TableCell>

                                        <div className="flex items-center gap-2">

                                            <File className="size-4 shrink-0" />

                                            <span className="break-all">

                                                {object.name.slice(prefix.length)}

                                            </span>

                                        </div>

                                    </TableCell>

                                    <TableCell>

                                        {formatBytes(object.size)}

                                    </TableCell>

                                    <TableCell>

                                        <Badge variant="outline">

                                            {object.storageTier ?? "Standard"}

                                        </Badge>

                                    </TableCell>

                                    <TableCell>

                                        {formatDate(object.timeModified)}

                                    </TableCell>

                                    <TableCell>

                                        <div className="flex justify-end gap-1">

                                            {object.archivalState === "Archived" ? (

                                                <Button

                                                    size="icon"

                                                    variant="ghost"

                                                    title="Restore archived object"

                                                    disabled={busy || readOnly}

                                                    onClick={() => openAction({

                                                        type: "restore",

                                                        name: object.name,

                                                    })}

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

                                                            object.name,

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

                                                onClick={() => openAction({

                                                    type: "rename",

                                                    name: object.name,

                                                })}

                                            >

                                                <Pencil className="size-4" />

                                            </Button>

                                            <Button

                                                size="icon"

                                                variant="ghost"

                                                title="Delete"

                                                disabled={busy || readOnly}

                                                onClick={() => openAction({

                                                    type: "delete",

                                                    name: object.name,

                                                })}

                                            >

                                                <Trash2 className="size-4 text-destructive" />

                                            </Button>

                                        </div>

                                    </TableCell>

                                </TableRow>

                            ))}

                        </TableBody>

                    </Table>

                    {folders.length === 0 && objects.length === 0 && (

                        <div className="p-12 text-center text-muted-foreground">

                            This folder is empty.

                        </div>

                    )}

                </div>

            )}

            <div className="flex items-center justify-between">

                <p className="text-sm text-muted-foreground">

                    Page {pages.length}

                </p>

                <div className="flex gap-2">

                    <Button

                        variant="outline"

                        disabled={pages.length === 1 || query.isFetching}

                        onClick={() =>

                            setPages(previous => previous.slice(0, -1))

                        }

                    >

                        <ArrowLeft className="size-4" />

                        Previous

                    </Button>

                    <Button

                        variant="outline"

                        disabled={

                            !query.currentData?.nextStartWith ||

                            query.isFetching

                        }

                        onClick={() => {

                            const next =
                                query.currentData?.nextStartWith;

                            if (next) {

                                setPages(previous => [...previous, next]);

                            }

                        }}

                    >

                        Next

                        <ArrowRight className="size-4" />

                    </Button>

                </div>

            </div>

            <Dialog

                open={action !== null}

                onOpenChange={open => {

                    if (!open && !busy) setAction(null);

                }}

            >

                <DialogContent>

                    <DialogHeader>

                        <DialogTitle className="capitalize">

                            {action?.type} Object

                        </DialogTitle>

                        <DialogDescription>

                            {action && "name" in action

                                ? action.name

                                : "Create a new folder"}

                        </DialogDescription>

                    </DialogHeader>

                    {action?.type === "delete" && (

                        <p className="text-sm text-destructive">

                            Type the full object name to confirm deletion.

                        </p>

                    )}

                    {action?.type === "restore" && (

                        <p className="text-sm text-muted-foreground">

                            Enter restoration duration in hours.

                            Archive retrieval may incur charges.

                        </p>

                    )}

                    <Input

                        type={action?.type === "restore"

                            ? "number"

                            : "text"}

                        value={value}

                        onChange={event =>

                            setValue(event.target.value)

                        }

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

                            variant={action?.type === "delete"

                                ? "destructive"

                                : "default"}

                            disabled={

                                busy ||

                                !value.trim() ||

                                (action?.type === "delete" &&

                                    value !== action.name) ||

                                (action?.type === "restore" &&

                                    (!Number.isInteger(Number(value)) ||

                                        Number(value) < 1 ||

                                        Number(value) > 240))

                            }

                            onClick={() => void submitAction()}

                        >

                            {busy ? "Processing..." : "Confirm"}

                        </Button>

                    </DialogFooter>

                </DialogContent>

            </Dialog>

        </div>
    );
}