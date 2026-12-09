import {
    Lock,
    CheckCircle2,
    Circle,
    Loader2,
    AlertCircle,
} from "lucide-react";

import {
    formatFileSize,
} from "../../utils/fileManager.utils";

import type {
    FileEditorCursor,
} from "./FileEditor";

interface FileEditorStatusBarProps {

    content: string;

    language: string;

    byteSize: number;

    dirty: boolean;

    saving: boolean;

    readOnly: boolean;

    conflict: boolean;

    cursor: FileEditorCursor;
}

export default function FileEditorStatusBar({
    content,
    language,
    byteSize,
    dirty,
    saving,
    readOnly,
    conflict,
    cursor,
}: FileEditorStatusBarProps) {

    const lineCount =
        content.split(/\r\n|\r|\n/).length;

    const lineEnding =
        content.includes("\r\n")
            ? "CRLF"
            : "LF";

    return (
        <div className="flex min-h-8 shrink-0 flex-wrap items-center justify-between gap-2 border-t bg-muted/30 px-3 py-1 text-[11px] text-muted-foreground">

            {/* Left section */}

            <div className="flex flex-wrap items-center gap-3">

                {saving ? (

                    <span className="flex items-center gap-1.5">

                        <Loader2 className="size-3 animate-spin" />

                        Saving...

                    </span>

                ) : conflict ? (

                    <span className="flex items-center gap-1.5 text-destructive">

                        <AlertCircle className="size-3" />

                        Version conflict

                    </span>

                ) : readOnly ? (

                    <span className="flex items-center gap-1.5">

                        <Lock className="size-3" />

                        Read only

                    </span>

                ) : dirty ? (

                    <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">

                        <Circle className="size-2.5 fill-current" />

                        Modified

                    </span>

                ) : (

                    <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">

                        <CheckCircle2 className="size-3" />

                        Saved

                    </span>

                )}

                <span>
                    {formatFileSize(byteSize)}
                </span>

                <span>
                    {lineCount.toLocaleString()} lines
                </span>

            </div>

            {/* Right section */}

            <div className="flex flex-wrap items-center gap-3">

                <span>
                    Ln {cursor.line}, Col {cursor.column}
                </span>

                {cursor.selectionLength > 0 && (

                    <span>
                        ({cursor.selectionLength} selected)
                    </span>

                )}

                <span>UTF-8</span>

                <span>{lineEnding}</span>

                <span className="capitalize">
                    {language}
                </span>

            </div>

        </div>
    );
}