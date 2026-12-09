import {
    Save,
    RefreshCw,
    Undo2,
    Redo2,
    Search,
    Replace,
    Braces,
    WrapText,
    Map,
    Maximize2,
    Minimize2,
    Minus,
    Plus,
    Loader2,
} from "lucide-react";

import {
    Separator,
} from "@/components/ui/separator";

import FileManagerButton from "../FileManagerButton";

interface FileEditorToolbarProps {

    dirty: boolean;
    saving: boolean;
    readOnly: boolean;
    conflict: boolean;
    exceedsLimit: boolean;
    language: string;
    wordWrap: boolean;
    minimap: boolean;
    fullscreen: boolean;
    fontSize: number;

    onSave: () => void;
    onReload: () => void;
    onUndo: () => void;
    onRedo: () => void;
    onFind: () => void;
    onReplace: () => void;
    onFormat: () => void;
    onToggleWordWrap: () => void;
    onToggleMinimap: () => void;
    onToggleFullscreen: () => void;
    onIncreaseFontSize: () => void;
    onDecreaseFontSize: () => void;
}

export default function FileEditorToolbar({
    dirty,
    saving,
    readOnly,
    conflict,
    exceedsLimit,
    language,
    wordWrap,
    minimap,
    fullscreen,
    fontSize,
    onSave,
    onReload,
    onUndo,
    onRedo,
    onFind,
    onReplace,
    onFormat,
    onToggleWordWrap,
    onToggleMinimap,
    onToggleFullscreen,
    onIncreaseFontSize,
    onDecreaseFontSize,
}: FileEditorToolbarProps) {

    return (
        <div className="flex shrink-0 flex-wrap items-center gap-1 border-b bg-muted/20 px-2 py-1.5">

            <FileManagerButton
                icon={saving ? Loader2 : Save}
                label="Save"
                shortcut="Ctrl/Cmd + S"
                loading={saving}
                disabled={
                    saving ||
                    readOnly ||
                    !dirty ||
                    conflict ||
                    exceedsLimit
                }
                onClick={onSave}
            />

            <FileManagerButton
                icon={RefreshCw}
                label="Reload remote file"
                iconOnly
                disabled={saving}
                onClick={onReload}
            />

            <Separator
                orientation="vertical"
                className="mx-1 h-5"
            />

            <FileManagerButton
                icon={Undo2}
                label="Undo"
                shortcut="Ctrl/Cmd + Z"
                iconOnly
                disabled={readOnly || saving}
                onClick={onUndo}
            />

            <FileManagerButton
                icon={Redo2}
                label="Redo"
                iconOnly
                disabled={readOnly || saving}
                onClick={onRedo}
            />

            <Separator
                orientation="vertical"
                className="mx-1 h-5"
            />

            <FileManagerButton
                icon={Search}
                label="Find"
                shortcut="Ctrl/Cmd + F"
                iconOnly
                onClick={onFind}
            />

            <FileManagerButton
                icon={Replace}
                label="Find and replace"
                iconOnly
                disabled={readOnly || saving}
                onClick={onReplace}
            />

            {language === "json" && (

                <FileManagerButton
                    icon={Braces}
                    label="Format JSON"
                    iconOnly
                    disabled={readOnly || saving}
                    onClick={onFormat}
                />

            )}

            <Separator
                orientation="vertical"
                className="mx-1 h-5"
            />

            <FileManagerButton
                icon={WrapText}
                label="Toggle word wrap"
                iconOnly
                active={wordWrap}
                onClick={onToggleWordWrap}
            />

            <FileManagerButton
                icon={Map}
                label="Toggle minimap"
                iconOnly
                active={minimap}
                onClick={onToggleMinimap}
            />

            <Separator
                orientation="vertical"
                className="mx-1 h-5"
            />

            <FileManagerButton
                icon={Minus}
                label="Decrease font size"
                iconOnly
                disabled={fontSize <= 10}
                onClick={onDecreaseFontSize}
            />

            <span className="min-w-8 text-center text-xs text-muted-foreground">
                {fontSize}px
            </span>

            <FileManagerButton
                icon={Plus}
                label="Increase font size"
                iconOnly
                disabled={fontSize >= 24}
                onClick={onIncreaseFontSize}
            />

            <div className="flex-1" />

            {dirty && (

                <span className="px-2 text-xs font-medium text-amber-600 dark:text-amber-400">
                    Unsaved changes
                </span>

            )}

            <FileManagerButton
                icon={
                    fullscreen
                        ? Minimize2
                        : Maximize2
                }
                label={
                    fullscreen
                        ? "Exit fullscreen"
                        : "Fullscreen"
                }
                iconOnly
                onClick={onToggleFullscreen}
            />

        </div>
    );
}