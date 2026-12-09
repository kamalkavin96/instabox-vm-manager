// ============================================================
// FILE TYPES
// ============================================================

export type FileType =
    | "FILE"
    | "DIRECTORY"
    | "SYMBOLIC_LINK"
    | "OTHER";

export type FileViewMode = "list" | "grid";

export type FileSortField =
    | "name"
    | "size"
    | "modifiedAt"
    | "type"
    | "permissions";

export type FileSortDirection = "asc" | "desc";

export type FileConflictPolicy = "FAIL" | "SKIP";

export type FileClipboardOperation = "copy" | "cut";

// ============================================================
// FILE ENTRY
// ============================================================

export interface FileEntry {
    name: string;
    path: string;
    type: FileType;
    size: number;
    extension: string;
    modifiedAt: string | null;
    accessedAt: string | null;
    permissions: string;
    permissionText: string;
    uid: number;
    gid: number;
    hidden: boolean;
    symbolicLink: boolean;
}

// ============================================================
// DIRECTORY
// ============================================================

export interface DirectoryResponse {
    machineId: string;
    path: string;
    parentPath: string;
    homePath: string;
    totalEntries: number;
    directoryCount: number;
    fileCount: number;
    entries: FileEntry[];
}

export interface DirectoryRequest {
    machineId: string;
    path?: string;
}

// ============================================================
// CONNECTION
// ============================================================

export interface FileConnectionResponse {
    machineId: string;
    configured: boolean;
    connected: boolean;
    status: string;
    homePath: string | null;
    message: string;
    checkedAt: string;
}

export interface FileHomeResponse {
    machineId: string;
    path: string;
}

// ============================================================
// COMMON REQUESTS
// ============================================================

export interface MachineRequest {
    machineId: string;
}

export interface FilePathRequest extends MachineRequest {
    path: string;
}

export interface CreateFileRequest extends FilePathRequest {
    name: string;
}

export interface CreateFolderRequest extends FilePathRequest {
    name: string;
}

export interface RenameFileRequest extends FilePathRequest {
    newName: string;
}

export interface DuplicateFileRequest extends FilePathRequest {
    newName: string;
}

// ============================================================
// BULK OPERATIONS
// ============================================================

export interface DeleteFilesRequest extends MachineRequest {
    paths: string[];
    recursive: boolean;
}

export interface CopyFilesRequest extends MachineRequest {
    paths: string[];
    destination: string;
    conflictPolicy?: FileConflictPolicy;
}

export type MoveFilesRequest = CopyFilesRequest;

export interface FilePermissionRequest extends MachineRequest {
    paths: string[];
    permissions: string;
}

// ============================================================
// OPERATION RESPONSES
// ============================================================

export interface FileOperationResponse {
    success: boolean;
    operation: string;
    path: string;
    message: string;
    completedAt: string;
}

export interface BulkFileItemResult {
    source: string;
    destination: string | null;
    status: "SUCCESS" | "FAILED" | "SKIPPED";
    message: string;
}

export interface BulkFileOperationResponse {
    operation: string;
    total: number;
    succeeded: number;
    failed: number;
    skipped: number;
    results: BulkFileItemResult[];
    completedAt: string;
}

// ============================================================
// FILE CONTENT
// ============================================================

export interface FileContentResponse {
    name: string;
    path: string;
    content: string;
    encoding: string;
    language: string;
    size: number;
    version: string;
    modifiedAt: string | null;
    editable: boolean;
}

export interface UpdateFileRequest extends FilePathRequest {
    content: string;
    version: string;
}

// ============================================================
// FILE TRANSFER
// ============================================================

export interface UploadFilesRequest extends FilePathRequest {
    files: File[];
}

export interface FileTransferItem {
    name: string;
    path: string | null;
    size: number;
    success: boolean;
    message: string;
}

export interface FileTransferResponse {
    total: number;
    succeeded: number;
    failed: number;
    transferredBytes: number;
    files: FileTransferItem[];
    completedAt: string;
}

export type FileTransferStatus =
    | "queued"
    | "uploading"
    | "processing"
    | "downloading"
    | "completed"
    | "failed"
    | "cancelled";

export type FileTransferDirection =
    | "upload"
    | "download";

export interface FileTransferTask {

    id: string;

    machineId: string;

    name: string;

    path: string;

    size: number;

    transferredBytes: number;

    progress: number;

    speed?: number;

    remainingSeconds?: number;

    direction: FileTransferDirection;

    status: FileTransferStatus;

    error?: string;

    createdAt: string;

    startedAt?: string;

    completedAt?: string;
}

// ============================================================
// CLIPBOARD
// ============================================================

export interface FileClipboard {
    machineId: string;
    operation: FileClipboardOperation;
    entries: FileEntry[];
}

// ============================================================
// BOOKMARKS
// ============================================================

export interface FileBookmark {
    id: string;
    machineId: string;
    name: string;
    path: string;
}

// ============================================================
// PREFERENCES
// ============================================================

export interface FileManagerPreferences {
    viewMode: FileViewMode;
    sortField: FileSortField;
    sortDirection: FileSortDirection;
    showHiddenFiles: boolean;
    foldersFirst: boolean;
    showSidebar: boolean;
    showDetailsPanel: boolean;
}

// ============================================================
// COMPONENT PROPS
// ============================================================

export interface FileManagerExplorerProps {
    machineId?: string;
    showMachineSelector?: boolean;
    embedded?: boolean;
    initialPath?: string;
}

export interface FileBreadcrumbItem {
    name: string;
    path: string;
}