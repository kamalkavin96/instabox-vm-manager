import { useMemo, useState } from "react";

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
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import {
    useGetHuggingFaceBucketFilesQuery,
} from "../api/huggingFaceBucketApi";

import type {
    HuggingFaceBucketIdentifier,
} from "../types/bucket.types";

import {
    formatBytes,
    formatDate,
    getFileName,
    isDirectory,
} from "../utils/bucket.utils";

interface Props {
    identifier: HuggingFaceBucketIdentifier;
    bucketUri: string;
}

const BucketFileExplorer = ({
    identifier,
    bucketUri,
}: Props) => {

    const [prefix, setPrefix] = useState("");

    const [search, setSearch] = useState("");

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

    const breadcrumbs = prefix
        .split("/")
        .filter(Boolean);

    const filteredFiles = useMemo(() => {

        const query = search.trim().toLowerCase();

        return files
            .filter(file =>
                getFileName(file.path)
                    .toLowerCase()
                    .includes(query)
            )
            .sort((first, second) => {

                const firstDirectory = isDirectory(first.type);

                const secondDirectory = isDirectory(second.type);

                if (firstDirectory !== secondDirectory) {

                    return firstDirectory ? -1 : 1;

                }

                return first.path.localeCompare(second.path);

            });

    }, [files, search]);

    const folderCount = files.filter(
        file => isDirectory(file.type)
    ).length;

    const fileCount = files.length - folderCount;

    const totalSize = files.reduce(
        (total, file) =>
            total + (isDirectory(file.type) ? 0 : file.size ?? 0),
        0
    );

    const navigateTo = (path: string) => {

        setPrefix(path);

        setSearch("");

    };

    const navigateUp = () => {

        navigateTo(
            breadcrumbs.slice(0, -1).join("/")
        );

    };

    const copyFilePath = async (path: string) => {

        try {

            await navigator.clipboard.writeText(
                `${bucketUri}/${path}`
            );

            toast.success("File path copied");

        } catch {

            toast.error("Unable to copy file path");

        }
    };

    return (
        <div className="space-y-4">

            {/* Toolbar */}

            <div className="rounded-xl border bg-card">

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
                        onClick={() => navigateTo("")}
                        title="Root directory"
                    >
                        <Home className="size-4" />
                    </Button>

                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1 text-sm">

                        <button
                            onClick={() => navigateTo("")}
                            className="font-medium hover:text-primary"
                        >
                            Root
                        </button>

                        {breadcrumbs.map((segment, index) => (

                            <div
                                key={index}
                                className="flex items-center gap-1"
                            >

                                <ChevronRight className="size-4 text-muted-foreground" />

                                <button
                                    className="hover:text-primary"
                                    onClick={() =>
                                        navigateTo(
                                            breadcrumbs
                                                .slice(0, index + 1)
                                                .join("/")
                                        )
                                    }
                                >
                                    {segment}
                                </button>

                            </div>

                        ))}

                    </div>

                    <Button
                        variant="outline"
                        size="icon"
                        disabled={isFetching}
                        onClick={() => refetch()}
                        title="Refresh files"
                    >

                        <RefreshCw
                            className={`size-4 ${isFetching ? "animate-spin" : ""}`}
                        />

                    </Button>

                </div>

                <div className="flex flex-col gap-3 p-3 md:flex-row md:items-center">

                    <div className="relative flex-1">

                        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                        <Input
                            value={search}
                            onChange={event => setSearch(event.target.value)}
                            placeholder="Search current folder..."
                            className="pl-9"
                        />

                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">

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

            <div className="overflow-x-auto rounded-xl border bg-card">

                {isLoading || (isFetching && files.length === 0) ? (

                    <div className="space-y-3 p-4">

                        {Array.from({ length: 6 }).map((_, index) => (

                            <Skeleton
                                key={index}
                                className="h-12 w-full"
                            />

                        ))}

                    </div>

                ) : isError ? (

                    <div className="flex flex-col items-center gap-3 p-10">

                        <AlertCircle className="size-8 text-destructive" />

                        <p className="text-sm">
                            Unable to retrieve bucket files
                        </p>

                        <Button
                            variant="outline"
                            onClick={() => refetch()}
                        >
                            Retry
                        </Button>

                    </div>

                ) : filteredFiles.length === 0 ? (

                    <div className="flex flex-col items-center gap-3 p-12">

                        <FolderOpen className="size-12 text-muted-foreground" />

                        <p className="text-sm text-muted-foreground">

                            {search
                                ? "No matching files"
                                : "This folder is empty"}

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

                                <TableHead className="w-16">
                                    Actions
                                </TableHead>

                            </TableRow>

                        </TableHeader>

                        <TableBody>

                            {filteredFiles.map(file => {

                                const directory = isDirectory(file.type);

                                return (

                                    <TableRow key={file.path}>

                                        <TableCell>

                                            {directory ? (

                                                <button
                                                    onClick={() => navigateTo(file.path)}
                                                    className="flex items-center gap-3 font-medium hover:text-primary"
                                                >

                                                    <Folder className="size-5 shrink-0 fill-amber-500/20 text-amber-500" />

                                                    {getFileName(file.path)}

                                                </button>

                                            ) : (

                                                <div className="flex items-center gap-3">

                                                    <File className="size-5 shrink-0 text-muted-foreground" />

                                                    <span className="max-w-80 truncate">
                                                        {getFileName(file.path)}
                                                    </span>

                                                </div>

                                            )}

                                        </TableCell>

                                        <TableCell className="text-xs text-muted-foreground">

                                            {directory
                                                ? "Folder"
                                                : file.contentType || "File"}

                                        </TableCell>

                                        <TableCell>

                                            {directory
                                                ? "—"
                                                : formatBytes(file.size)}

                                        </TableCell>

                                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">

                                            {file.uploadedAt
                                                ? formatDate(file.uploadedAt)
                                                : "—"}

                                        </TableCell>

                                        <TableCell>

                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                title="Copy path"
                                                onClick={() =>
                                                    copyFilePath(file.path)
                                                }
                                            >
                                                <Copy className="size-4" />
                                            </Button>

                                        </TableCell>

                                    </TableRow>

                                );

                            })}

                        </TableBody>

                    </Table>

                )}

            </div>

        </div>
    );
};

export default BucketFileExplorer;