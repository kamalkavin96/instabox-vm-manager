import {
    useEffect,
    useRef,
    useState,
} from "react";

import Editor, {
    type OnMount,
} from "@monaco-editor/react";

import type {
    editor,
} from "monaco-editor";

import {
    Loader2,
} from "lucide-react";

export interface FileEditorCursor {
    line: number;
    column: number;
    selectionLength: number;
}

interface FileEditorProps {
    content: string;
    language: string;
    readOnly?: boolean;
    wordWrap?: boolean;
    minimap?: boolean;
    fontSize?: number;
    onChange: (content: string) => void;
    onSave: () => void;
    onCursorChange?: (cursor: FileEditorCursor) => void;
    onEditorReady?: (
        instance: editor.IStandaloneCodeEditor
    ) => void;
}

function useEditorTheme() {

    const getTheme = () =>
        document.documentElement.classList.contains("dark")
            ? "vs-dark"
            : "vs";

    const [theme, setTheme] = useState(getTheme);

    useEffect(() => {

        const observer = new MutationObserver(() => {
            setTheme(getTheme());
        });

        observer.observe(
            document.documentElement,
            {
                attributes: true,
                attributeFilter: ["class"],
            }
        );

        return () => observer.disconnect();

    }, []);

    return theme;
}

export default function FileEditor({
    content,
    language,
    readOnly = false,
    wordWrap = true,
    minimap = false,
    fontSize = 13,
    onChange,
    onSave,
    onCursorChange,
    onEditorReady,
}: FileEditorProps) {

    const theme = useEditorTheme();

    const callbacksRef = useRef({
        onSave,
        onCursorChange,
        onEditorReady,
    });

    const subscriptionsRef = useRef<
        Array<{ dispose: () => void }>
    >([]);

    useEffect(() => {

        callbacksRef.current = {
            onSave,
            onCursorChange,
            onEditorReady,
        };

    }, [
        onSave,
        onCursorChange,
        onEditorReady,
    ]);

    useEffect(() => {

        return () => {

            subscriptionsRef.current.forEach(
                (subscription) => subscription.dispose()
            );

            subscriptionsRef.current = [];
        };

    }, []);

    const handleMount: OnMount = (
        instance,
        monaco
    ) => {

        subscriptionsRef.current.forEach(
            (subscription) => subscription.dispose()
        );

        subscriptionsRef.current = [];

        // Ctrl / Cmd + S

        instance.addCommand(
            monaco.KeyMod.CtrlCmd |
            monaco.KeyCode.KeyS,
            () => {
                callbacksRef.current.onSave();
            }
        );

        // Cursor and selection tracking.

        const cursorSubscription =
            instance.onDidChangeCursorSelection(
                (event) => {

                    const model = instance.getModel();

                    const selectionLength =
                        model?.getValueLengthInRange(
                            event.selection
                        ) ?? 0;

                    callbacksRef.current.onCursorChange?.({
                        line:
                            event.selection.positionLineNumber,

                        column:
                            event.selection.positionColumn,

                        selectionLength,
                    });
                }
            );

        subscriptionsRef.current.push(
            cursorSubscription
        );

        callbacksRef.current.onEditorReady?.(
            instance
        );

        instance.focus();
    };

    return (
        <div
            data-file-shortcuts="ignore"
            className="min-h-0 min-w-0 flex-1 overflow-hidden"
        >

            <Editor
                height="100%"

                value={content}

                language={language}

                theme={theme}

                onMount={handleMount}

                onChange={(value) =>
                    onChange(value ?? "")
                }

                loading={

                    <div className="flex h-full items-center justify-center gap-2 text-sm text-muted-foreground">

                        <Loader2 className="size-5 animate-spin" />

                        Loading editor...

                    </div>
                }

                options={{

                    readOnly,

                    automaticLayout: true,

                    fontSize,

                    fontFamily:
                        "'JetBrains Mono', 'Fira Code', Consolas, monospace",

                    fontLigatures: true,

                    lineNumbers: "on",

                    lineNumbersMinChars: 4,

                    glyphMargin: false,

                    folding: true,

                    foldingHighlight: true,

                    minimap: {
                        enabled: minimap,
                    },

                    wordWrap:
                        wordWrap ? "on" : "off",

                    scrollBeyondLastLine: false,

                    smoothScrolling: true,

                    cursorBlinking: "smooth",

                    cursorSmoothCaretAnimation: "on",

                    renderLineHighlight: "line",

                    renderWhitespace: "selection",

                    bracketPairColorization: {
                        enabled: true,
                    },

                    matchBrackets: "always",

                    autoClosingBrackets: "languageDefined",

                    autoClosingQuotes: "languageDefined",

                    formatOnPaste: false,

                    formatOnType: false,

                    tabSize: 4,

                    insertSpaces: true,

                    detectIndentation: true,

                    contextmenu: true,

                    quickSuggestions: !readOnly,

                    suggestOnTriggerCharacters: !readOnly,

                    mouseWheelZoom: true,

                    overviewRulerBorder: false,

                    padding: {
                        top: 12,
                        bottom: 12,
                    },

                    scrollbar: {
                        verticalScrollbarSize: 10,
                        horizontalScrollbarSize: 10,
                    },
                }}
            />

        </div>
    );
}