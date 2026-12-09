import {
    useEffect,
    useRef,
    type RefObject,
} from "react";

interface FileKeyboardOptions {

    containerRef: RefObject<HTMLElement | null>;

    enabled?: boolean;

    onCopy?: () => void;

    onCut?: () => void;

    onPaste?: () => void;

    onDelete?: () => void;

    onRename?: () => void;

    onSelectAll?: () => void;

    onClearSelection?: () => void;

    onRefresh?: () => void;

    onOpen?: () => void;

    onGoBack?: () => void;

    onGoForward?: () => void;

    onGoUp?: () => void;

    onSearch?: () => void;

    onNewFolder?: () => void;
}

// ============================================================
// INTERACTIVE ELEMENTS
// ============================================================

const INTERACTIVE_SELECTOR = [

    "input",

    "textarea",

    "select",

    "button",

    "a[href]",

    "[contenteditable]:not([contenteditable='false'])",

    "[role='textbox']",

    "[role='dialog']",

    "[role='alertdialog']",

    "[role='menu']",

    "[role='menuitem']",

    "[role='menuitemcheckbox']",

    "[role='menuitemradio']",

    "[role='checkbox']",

    "[role='combobox']",

    "[role='listbox']",

    "[role='option']",

    "[role='switch']",

    "[role='slider']",

    ".monaco-editor",

    "[data-file-shortcuts='ignore']",

].join(",");

// ============================================================
// KEYBOARD SHORTCUTS HOOK
// ============================================================

export function useFileKeyboardShortcuts(
    options: FileKeyboardOptions
) {

    const {
        containerRef,
        enabled = true,
    } = options;

    const optionsRef = useRef(options);

    // Keep the latest callbacks without re-registering
    // the keyboard event listener on every render.

    useEffect(() => {

        optionsRef.current = options;

    }, [options]);

    useEffect(() => {

        if (!enabled) return;

        const container = containerRef.current;

        if (!container) return;

        const handleKeyDown = (
            event: KeyboardEvent
        ) => {

            const currentOptions = optionsRef.current;

            // ================================================
            // EVENT VALIDATION
            // ================================================

            if (
                currentOptions.enabled === false ||
                event.defaultPrevented ||
                event.isComposing
            ) {

                return;
            }

            const target = event.target;

            if (!(target instanceof Element)) {

                return;
            }

            // Ignore events originating outside the workspace.

            if (!container.contains(target)) {

                return;
            }

            // Prevent interference with interactive components.

            if (target.closest(INTERACTIVE_SELECTOR)) {

                return;
            }

            // Prevent shortcuts while a modal dialog is open.

            if (
                document.querySelector(
                    "[role='dialog'][aria-modal='true'], " +
                    "[role='alertdialog'][aria-modal='true']"
                )
            ) {

                return;
            }

            // ================================================
            // KEY INFORMATION
            // ================================================

            const modifier =
                event.ctrlKey || event.metaKey;

            const key = event.key.toLowerCase();

            let handler: (() => void) | undefined;

            // ================================================
            // CTRL / CMD SHORTCUTS
            // ================================================

            if (modifier && !event.altKey) {

                if (event.shiftKey) {

                    switch (key) {

                        case "n":
                            handler =
                                currentOptions.onNewFolder;
                            break;
                    }

                } else {

                    switch (key) {

                        case "a":
                            handler =
                                currentOptions.onSelectAll;
                            break;

                        case "c":
                            handler =
                                currentOptions.onCopy;
                            break;

                        case "x":
                            handler =
                                currentOptions.onCut;
                            break;

                        case "v":
                            handler =
                                currentOptions.onPaste;
                            break;

                        case "f":
                            handler =
                                currentOptions.onSearch;
                            break;

                        case "r":
                            handler =
                                currentOptions.onRefresh;
                            break;
                    }
                }

            // ================================================
            // ALT SHORTCUTS
            // ================================================

            } else if (
                event.altKey &&
                !modifier &&
                !event.shiftKey
            ) {

                switch (key) {

                    case "arrowleft":
                        handler =
                            currentOptions.onGoBack;
                        break;

                    case "arrowright":
                        handler =
                            currentOptions.onGoForward;
                        break;

                    case "arrowup":
                        handler =
                            currentOptions.onGoUp;
                        break;
                }

            // ================================================
            // STANDARD SHORTCUTS
            // ================================================

            } else if (
                !modifier &&
                !event.altKey &&
                !event.shiftKey
            ) {

                switch (key) {

                    case "delete":
                        handler =
                            currentOptions.onDelete;
                        break;

                    case "f2":
                        handler =
                            currentOptions.onRename;
                        break;

                    case "f5":
                        handler =
                            currentOptions.onRefresh;
                        break;

                    case "escape":
                        handler =
                            currentOptions.onClearSelection;
                        break;

                    case "enter":
                        handler =
                            currentOptions.onOpen;
                        break;
                }
            }

            // ================================================
            // EXECUTE SHORTCUT
            // ================================================

            if (!handler) {

                return;
            }

            event.preventDefault();

            event.stopPropagation();

            // Prevent repeated operations when a key is held.

            if (event.repeat) {

                return;
            }

            handler();
        };

        // ================================================
        // REGISTER LISTENER
        // ================================================

        container.addEventListener(
            "keydown",
            handleKeyDown
        );

        // ================================================
        // CLEANUP
        // ================================================

        return () => {

            container.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };

    }, [containerRef, enabled]);
}