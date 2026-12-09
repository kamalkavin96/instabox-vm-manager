import {
    useRef,
    useState,
} from "react";

import {
    FileCode,
    Loader2,
    AlertTriangle,
    RefreshCw,
    Copy,
} from "lucide-react";

import type {
    editor,
} from "monaco-editor";

import { toast } from "sonner";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";

import {
    AlertDialog,
    AlertDialogContent,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogCancel,
    AlertDialogAction,
} from "@/components/ui/alert-dialog";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import FileEditor from "../editor/FileEditor";
import FileEditorToolbar from "../editor/FileEditorToolbar";
import FileEditorStatusBar from "../editor/FileEditorStatusBar";

import type {
    FileEditorCursor,
} from "../editor/FileEditor";

import type {
    FileEntry,
} from "../../types/fileManager.types";

import {
    useFileEditor,
} from "../../hooks/useFileEditor";

interface FileEditorDialogProps {
    open: boolean;
    machineId: string;
    entry: FileEntry;
    onClose: () => void;
}

type PendingAction =
    | "close"
    | "reload"
    | null;

export default function FileEditorDialog({
    open,
    machineId,
    entry,
    onClose,
}: FileEditorDialogProps) {

    const file = useFileEditor({
        machineId,
        path: entry.path,
    });

    const editorRef =
        useRef<editor.IStandaloneCodeEditor | null>(null);

    const [fullscreen, setFullscreen] =
        useState(false);

    const [wordWrap, setWordWrap] =
        useState(true);

    const [minimap, setMinimap] =
        useState(false);

    const [fontSize, setFontSize] =
        useState(13);

    const [pendingAction, setPendingAction] =
        useState<PendingAction>(null);

    const [cursor, setCursor] =
        useState<FileEditorCursor>({
            line: 1,
            column: 1,
            selectionLength: 0,
        });

    const busy =
        file.saving || file.refreshing;

    // ============================================================
    // CLOSE EDITOR
    // ============================================================

    const handleClose = () => {

        if (busy) return;

        if (file.dirty) {

            setPendingAction("close");

            return;
        }

        onClose();
    };

    // ============================================================
    // RELOAD FILE
    // ============================================================

    const handleReload = () => {

        if (busy) return;

        if (file.dirty) {

            setPendingAction("reload");

            return;
        }

        void file.reload();
    };

    // ============================================================
    // DISCARD CONFIRMATION
    // ============================================================

    const confirmDiscard = async () => {

        const action = pendingAction;

        setPendingAction(null);

        if (action === "close") {

            onClose();

        } else if (action === "reload") {

            await file.reload();
        }
    };

    // ============================================================
    // COPY LOCAL CONTENT
    // ============================================================

    const copyLocalContent = async () => {

        try {

            await navigator.clipboard.writeText(
                file.content
            );

            toast.success("Local content copied");

        } catch {

            toast.error("Unable to copy content");
        }
    };

    const runEditorAction = (
        actionId: string
    ) => {

        const action =
            editorRef.current?.getAction(actionId);

        if (action?.isSupported()) {

            void action.run().catch(() => {

                toast.error(
                    "Editor action could not be completed"
                );
            });
        }
    };

    const handleSave = () => {

        if (busy) return;

        void file.save();
    };

    return (
        <>

            <Dialog
                open={open}
                onOpenChange={(value) => {
                    if (!value) handleClose();
                }}
            >

                <DialogContent
                    className={cn(
                        "flex min-h-0 flex-col gap-0 overflow-hidden p-0",

                        fullscreen
                            ? "h-[100dvh] w-screen max-w-none rounded-none sm:max-w-none"
                            : "h-[85dvh] w-[95vw] max-w-6xl sm:max-w-6xl"
                    )}

                    onInteractOutside={(event) => {
                        event.preventDefault();
                    }}

                    onEscapeKeyDown={(event) => {

                        event.preventDefault();

                        // Use the dialog close button to close.
                        // Escape remains available to Monaco.
                    }}
                >

                    {/* Editor header */}

                    <DialogHeader className="shrink-0 border-b px-4 py-3 pr-12">

                        <DialogTitle className="flex items-center gap-2 text-sm">

                            <FileCode className="size-5 text-primary" />

                            <span className="truncate">
                                {entry.name}
                            </span>

                            {file.dirty && (

                                <span
                                    title="Unsaved changes"
                                    className="size-2 shrink-0 rounded-full bg-amber-500"
                                />

                            )}

                        </DialogTitle>

                        <DialogDescription className="break-all font-mono text-xs">
                            {entry.path}
                        </DialogDescription>

                    </DialogHeader>

                    {/* Loading */}

                    {file.loading && (

                        <div className="flex min-h-0 flex-1 items-center justify-center gap-2 text-sm text-muted-foreground">

                            <Loader2 className="size-5 animate-spin" />

                            Loading remote file...

                        </div>

                    )}

                    {/* Initial loading failure */}

                    {!file.document &&
                        !file.loading &&
                        file.error && (

                            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">

                                <AlertTriangle className="size-8 text-destructive" />

                                <p className="text-sm font-medium">
                                    Unable to open file
                                </p>

                                <p className="max-w-md text-xs text-muted-foreground">
                                    {file.error}
                                </p>

                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleReload}
                                >
                                    <RefreshCw className="size-4" />

                                    Retry
                                </Button>

                            </div>

                        )}

                    {/* Editor content */}

                    {file.document && (

                        <>

                            <FileEditorToolbar
                                dirty={file.dirty}
                                saving={busy}
                                readOnly={file.readOnly}
                                conflict={file.conflict}
                                exceedsLimit={file.exceedsLimit}
                                language={file.language}
                                wordWrap={wordWrap}
                                minimap={minimap}
                                fullscreen={fullscreen}
                                fontSize={fontSize}

                                onSave={handleSave}

                                onReload={handleReload}

                                onUndo={() => {

                                    editorRef.current?.trigger(
                                        "toolbar",
                                        "undo",
                                        null
                                    );
                                }}

                                onRedo={() => {

                                    editorRef.current?.trigger(
                                        "toolbar",
                                        "redo",
                                        null
                                    );
                                }}

                                onFind={() =>
                                    runEditorAction("actions.find")
                                }

                                onReplace={() =>
                                    runEditorAction(
                                        "editor.action.startFindReplaceAction"
                                    )
                                }

                                onFormat={file.formatJson}

                                onToggleWordWrap={() =>
                                    setWordWrap(
                                        (previous) => !previous
                                    )
                                }

                                onToggleMinimap={() =>
                                    setMinimap(
                                        (previous) => !previous
                                    )
                                }

                                onToggleFullscreen={() =>
                                    setFullscreen(
                                        (previous) => !previous
                                    )
                                }

                                onIncreaseFontSize={() =>
                                    setFontSize(
                                        (previous) =>
                                            Math.min(previous + 1, 24)
                                    )
                                }

                                onDecreaseFontSize={() =>
                                    setFontSize(
                                        (previous) =>
                                            Math.max(previous - 1, 10)
                                    )
                                }
                            />

                            {/* Error and conflict banner */}

                            {file.error && (

                                <div
                                    role="alert"
                                    className="flex flex-wrap items-center gap-2 border-b border-destructive/20 bg-destructive/5 px-3 py-2 text-xs text-destructive"
                                >

                                    <AlertTriangle className="size-4 shrink-0" />

                                    <span className="flex-1">
                                        {file.error}
                                    </span>

                                    {file.conflict && (

                                        <>

                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="h-7"
                                                onClick={() =>
                                                    void copyLocalContent()
                                                }
                                            >

                                                <Copy className="size-3.5" />

                                                Copy local content

                                            </Button>

                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="h-7"
                                                onClick={handleReload}
                                            >

                                                Reload

                                            </Button>

                                        </>

                                    )}

                                </div>

                            )}

                            {file.exceedsLimit && (

                                <div className="border-b bg-destructive/5 px-3 py-2 text-xs text-destructive">

                                    File content exceeds the maximum editor size. Reduce the content before saving.

                                </div>

                            )}

                            <FileEditor
                                content={file.content}

                                language={file.language}

                                readOnly={
                                    file.readOnly || busy
                                }

                                wordWrap={wordWrap}

                                minimap={minimap}

                                fontSize={fontSize}

                                onChange={file.setContent}

                                onSave={handleSave}

                                onCursorChange={setCursor}

                                onEditorReady={(instance) => {

                                    editorRef.current = instance;
                                }}
                            />

                            <FileEditorStatusBar
                                content={file.content}

                                language={file.language}

                                byteSize={file.byteSize}

                                dirty={file.dirty}

                                saving={file.saving}

                                readOnly={file.readOnly}

                                conflict={file.conflict}

                                cursor={cursor}
                            />

                        </>

                    )}

                </DialogContent>

            </Dialog>

            {/* Unsaved changes confirmation */}

            <AlertDialog
                open={pendingAction !== null}
                onOpenChange={(value) => {

                    if (!value) {
                        setPendingAction(null);
                    }
                }}
            >

                <AlertDialogContent>

                    <AlertDialogHeader>

                        <AlertDialogTitle className="flex items-center gap-2">

                            <AlertTriangle className="size-5 text-amber-500" />

                            Unsaved changes

                        </AlertDialogTitle>

                        <AlertDialogDescription>

                            {pendingAction === "reload"

                                ? "Reloading will replace your local changes with the current remote file content."

                                : "You have unsaved changes. Closing the editor will discard them."

                            }

                        </AlertDialogDescription>

                    </AlertDialogHeader>

                    <AlertDialogFooter>

                        <AlertDialogCancel>
                            Keep editing
                        </AlertDialogCancel>

                        <AlertDialogAction
                            className="bg-destructive text-white hover:bg-destructive/90"
                            onClick={() =>
                                void confirmDiscard()
                            }
                        >

                            {pendingAction === "reload"
                                ? "Discard and reload"
                                : "Discard changes"}

                        </AlertDialogAction>

                    </AlertDialogFooter>

                </AlertDialogContent>

            </AlertDialog>

        </>
    );
}