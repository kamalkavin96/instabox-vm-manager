import type { ReactNode } from "react";

import { X } from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    Dialog,
    DialogContent,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";

interface AppModalProps {
    open: boolean;
    onClose: () => void;

    title: string;
    description?: string;
    icon?: ReactNode;

    children: ReactNode;
    footer?: ReactNode;

    busy?: boolean;
    width?: number;
    height?: number;
}

export default function AppModal({
    open,
    onClose,
    title,
    description,
    icon,
    children,
    footer,
    busy = false,
    width = 680,
    height = 720,
}: AppModalProps) {

    const handleClose = () => {
        if (!busy) {
            onClose();
        }
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                if (!value) handleClose();
            }}
        >
            <DialogContent
                className="
                    !fixed
                    !inset-0
                    !m-auto
                    !block
                    !translate-x-0
                    !translate-y-0
                    !transform-none
                    !animate-none
                    !gap-0
                    !p-0
                    !overflow-hidden
                    !min-h-0
                    !min-w-0
                    rounded-xl
                    [&>button]:hidden
                "
                style={{
                    position: "fixed",

                    // No percentage-based positioning.
                    inset: 0,
                    margin: "auto",

                    // Reset both CSS transform mechanisms.
                    transform: "none",
                    translate: "none",
                    animation: "none",

                    width: `min(${width}px, calc(100vw - 24px))`,
                    maxWidth: "calc(100vw - 24px)",

                    height: `min(${height}px, calc(100dvh - 24px))`,
                    maxHeight: "calc(100dvh - 24px)",

                    minWidth: 0,
                    minHeight: 0,

                    display: "block",
                    padding: 0,
                    gap: 0,

                    overflow: "hidden",
                    boxSizing: "border-box",
                }}
                onEscapeKeyDown={(event) => {
                    if (busy) event.preventDefault();
                }}
                onInteractOutside={(event) => {
                    if (busy) event.preventDefault();
                }}
            >
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        width: "100%",
                        height: "100%",
                        minHeight: 0,
                        minWidth: 0,
                        overflow: "hidden",
                    }}
                >
                    {/* FIXED HEADER */}

                    <header
                        className="
                            border-b border-border
                            bg-background
                            px-4 py-3
                            sm:px-5
                        "
                        style={{
                            flex: "0 0 auto",
                            minWidth: 0,
                        }}
                    >
                        <div className="flex min-w-0 items-center gap-3">

                            {icon && (
                                <div
                                    className="
                                        flex size-10 shrink-0
                                        items-center justify-center
                                        rounded-lg
                                        border border-primary/15
                                        bg-primary/10
                                        text-primary
                                    "
                                >
                                    {icon}
                                </div>
                            )}

                            <div className="min-w-0 flex-1">

                                <DialogTitle className="text-base font-semibold">
                                    {title}
                                </DialogTitle>

                                <DialogDescription className="mt-1 text-xs">
                                    {description ?? title}
                                </DialogDescription>

                            </div>

                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                disabled={busy}
                                onClick={handleClose}
                                aria-label="Close dialog"
                                className="size-8 shrink-0"
                            >
                                <X className="size-4" />
                            </Button>

                        </div>
                    </header>

                    {/* SCROLLABLE BODY */}

                    <main
                        className="
                            px-4 py-4
                            sm:px-5
                            overscroll-contain
                        "
                        style={{
                            flex: "1 1 0",
                            minHeight: 0,
                            minWidth: 0,
                            width: "100%",
                            overflowY: "auto",
                            overflowX: "hidden",
                            boxSizing: "border-box",
                        }}
                    >
                        {children}
                    </main>

                    {/* FIXED FOOTER */}

                    {footer && (
                        <footer
                            className="
                                border-t border-border
                                bg-background
                                px-4 py-3
                                sm:px-5
                            "
                            style={{
                                flex: "0 0 auto",
                                width: "100%",
                                minWidth: 0,
                                boxSizing: "border-box",
                            }}
                        >
                            {footer}
                        </footer>
                    )}

                </div>
            </DialogContent>
        </Dialog>
    );
}