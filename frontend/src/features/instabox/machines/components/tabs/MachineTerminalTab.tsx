import { useEffect, useRef, useState } from "react";

import {
    RefreshCw,
    Maximize2,
    Minimize2,
    ExternalLink,
    Terminal as TerminalIcon,
} from "lucide-react";

import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";

import "@xterm/xterm/css/xterm.css";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type TerminalStatus =
    | "Connected"
    | "Connecting"
    | "Disconnected"
    | "Error";

interface Props {
    machineId: string;
}

const STATUS_COLORS: Record<TerminalStatus, string> = {
    Connected: "text-emerald-600 dark:text-emerald-400",
    Connecting: "text-amber-600 dark:text-amber-400",
    Disconnected: "text-muted-foreground",
    Error: "text-destructive",
};

export default function MachineTerminalTab({
    machineId,
}: Readonly<Props>) {

    const containerRef = useRef<HTMLDivElement>(null);

    const [status, setStatus] =
        useState<TerminalStatus>("Disconnected");

    const [attempt, setAttempt] = useState(0);
    const [expanded, setExpanded] = useState(false);

    // Terminal initialization and WebSocket connection
    useEffect(() => {
        const container = containerRef.current;

        if (!container) return;

        let disposed = false;
        let resizeFrame = 0;

        const terminal = new Terminal({
            cursorBlink: true,
            cursorStyle: "block",
            fontSize: 13,
            fontFamily: "'JetBrains Mono', monospace",
            scrollback: 3000,
            lineHeight: 1.2,
            theme: {
                background: "#0B0F17",
                foreground: "#F1F5F9",
                cursor: "#38BDF8",
                green: "#34D399",
                red: "#F87171",
                yellow: "#FBBF24",
                blue: "#60A5FA",
            },
        });

        const fitAddon = new FitAddon();

        terminal.loadAddon(fitAddon);
        terminal.open(container);

        // WebSocket URL
        const url = new URL(
            `${import.meta.env.VITE_WS_BASE_URL}/ws/machines/${encodeURIComponent(machineId)}/terminal`,
            window.location.origin
        );

        url.protocol =
            window.location.protocol === "https:"
                ? "wss:"
                : "ws:";

        const socket = new WebSocket(url);

        setStatus("Connecting");

        // Send messages to backend
        const send = (payload: object) => {
            if (
                !disposed &&
                socket.readyState === WebSocket.OPEN
            ) {
                socket.send(JSON.stringify(payload));
            }
        };

        // Fit terminal to available container size
        const resize = () => {
            if (
                disposed ||
                !container.clientWidth ||
                !container.clientHeight
            ) {
                return;
            }

            fitAddon.fit();

            send({
                type: "RESIZE",
                cols: terminal.cols,
                rows: terminal.rows,
                width: container.clientWidth,
                height: container.clientHeight,
            });
        };

        // Avoid excessive resize calls
        const scheduleResize = () => {
            cancelAnimationFrame(resizeFrame);

            resizeFrame = requestAnimationFrame(resize);
        };

        const observer = new ResizeObserver(scheduleResize);

        observer.observe(container);

        // Initial terminal fit
        scheduleResize();

        // Send keyboard input
        const inputSubscription = terminal.onData((data) => {
            send({
                type: "INPUT",
                data,
            });
        });

        // WebSocket connected
        socket.onopen = () => {
            if (disposed) return;

            setStatus("Connected");
            scheduleResize();
            terminal.focus();
        };

        // Receive terminal output
        socket.onmessage = (event) => {
            if (disposed) return;

            try {
                const message = JSON.parse(event.data);

                if (message.type === "OUTPUT") {
                    terminal.write(String(message.data ?? ""));
                }

                if (message.type === "ERROR") {
                    terminal.write(
                        `\r\n\x1b[31m${message.data ?? "Unknown error"}\x1b[0m\r\n`
                    );
                }

            } catch {
                terminal.write(String(event.data));
            }
        };

        // Connection error
        socket.onerror = () => {
            if (disposed) return;

            setStatus("Error");

            terminal.writeln(
                "\r\n\x1b[31mWebSocket connection failed.\x1b[0m"
            );
        };

        // Connection closed
        socket.onclose = () => {
            if (disposed) return;

            setStatus((previous) =>
                previous === "Error"
                    ? "Error"
                    : "Disconnected"
            );
        };

        // Cleanup
        return () => {
            disposed = true;

            cancelAnimationFrame(resizeFrame);

            observer.disconnect();
            inputSubscription.dispose();

            socket.onopen = null;
            socket.onmessage = null;
            socket.onerror = null;
            socket.onclose = null;

            socket.close();

            terminal.dispose();
        };

    }, [machineId, attempt]);

    // Escape key exits fullscreen
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setExpanded(false);
            }
        };

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, []);

    const handleReconnect = () => {
        setAttempt((previous) => previous + 1);
    };

    const handleExpand = () => {
        setExpanded((previous) => !previous);
    };

    return (
        <section
            className={cn(
                "flex h-full min-h-0 min-w-0 flex-col",
                "overflow-hidden rounded-md border border-border bg-card",
                expanded &&
                "fixed inset-3 z-50 h-auto shadow-2xl"
            )}
        >
            {/* Terminal toolbar */}
            <header className="
                flex shrink-0 flex-wrap items-center
                justify-between gap-2
                border-b border-border
                bg-card px-3 py-2
            ">
                {/* Terminal information */}
                <div className="flex min-w-0 items-center gap-3">

                    <div className="
                        flex size-7 shrink-0 items-center
                        justify-center rounded-md
                        bg-emerald-50 text-emerald-600
                        dark:bg-emerald-950/50
                        dark:text-emerald-400
                    ">
                        <TerminalIcon className="size-4" />
                    </div>

                    <span className="text-sm font-semibold">
                        SSH Terminal
                    </span>

                    <div className="h-4 w-px bg-border" />

                    <span
                        role="status"
                        className={cn(
                            "inline-flex items-center gap-1.5",
                            "text-xs font-medium",
                            STATUS_COLORS[status]
                        )}
                    >
                        <span className={cn(
                            "size-2 rounded-full bg-current",
                            status === "Connecting" && "animate-pulse"
                        )} />

                        {status}
                    </span>
                </div>

                {/* Terminal actions */}
                <div className="flex shrink-0 items-center gap-2">

                    <Button
                        size="sm"
                        variant="outline"
                        onClick={handleReconnect}
                    >
                        <RefreshCw className={cn(
                            "size-3.5 text-primary",
                            status === "Connecting" && "animate-spin"
                        )} />

                        Reconnect
                    </Button>

                    <Button
                        size="sm"
                        variant="outline"
                        onClick={handleExpand}
                    >
                        {expanded ? (
                            <Minimize2 className="size-3.5" />
                        ) : (
                            <Maximize2 className="size-3.5" />
                        )}

                        {expanded ? "Exit Fullscreen" : "Expand"}
                    </Button>

                    <Button
                        size="icon"
                        variant="outline"
                        className="size-8"
                        asChild
                    >
                        <a
                            href={`/terminal/${encodeURIComponent(machineId)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Open terminal separately"
                            title="Open terminal separately"
                        >
                            <ExternalLink className="size-3.5" />
                        </a>
                    </Button>

                </div>
            </header>

            {/* Terminal body - fills all remaining height */}
            <div className="
                relative min-h-0 min-w-0 flex-1
                overflow-hidden bg-[#0B0F17]
            ">
                <div
                    ref={containerRef}
                    className="absolute inset-2"
                />
            </div>

        </section>
    );
}