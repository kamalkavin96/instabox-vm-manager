import {
    useMemo,
} from "react";

import {
    useDispatch,
    useSelector,
} from "react-redux";

import {
    FolderOpen,
    RefreshCw,
    Loader2,
    Wifi,
    WifiOff,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import {
    useGetMachinesQuery,
} from "../../machines/services/machineApi";

import {
    useGetFileConnectionQuery,
} from "../services/fileManagerApi";

import {
    setSelectedFileMachine,
    type FileManagerState,
} from "../store/fileManagerSlice";

import type {
    FileManagerExplorerProps,
} from "../types/fileManager.types";

import {
    getFileManagerError,
} from "../utils/fileManager.utils";

import FileManagerWorkspace from "./FileManagerWorkspace";

import FileManagerMachineSelector, {
    type FileManagerMachineOption,
} from "./FileManagerMachineSelector";

import FileManagerConnectionState from "./FileManagerConnectionState";

import FileTransferIndicator from "./transfers/FileTransferIndicator";

interface FileManagerRootState {
    fileManager: FileManagerState;
}

export default function FileManagerExplorer({
    machineId,
    showMachineSelector = !machineId,
    embedded = false,
    initialPath,
}: FileManagerExplorerProps) {

    // ========================================================
    // REDUX
    // ========================================================

    const dispatch = useDispatch();

    const selectedMachineId = useSelector(
        (state: FileManagerRootState) =>
            state.fileManager.selectedMachineId
    );

    const activeMachineId =
        machineId || selectedMachineId || "";

    // ========================================================
    // MACHINES
    // ========================================================

    const machinesQuery = useGetMachinesQuery(
        undefined,
        {
            skip: !showMachineSelector,
            refetchOnMountOrArgChange: true,
        }
    );

    const machines = useMemo<FileManagerMachineOption[]>(
        () =>
            (machinesQuery.data ?? []).map((machine) => ({
                machineId: machine.machineId,
                name: machine.name || machine.machineId,
                state: machine.state ?? undefined,
            })),
        [machinesQuery.data]
    );

    // ========================================================
    // SFTP CONNECTION
    // ========================================================

    const connectionQuery = useGetFileConnectionQuery(
        activeMachineId,
        {
            skip: !activeMachineId,
            refetchOnMountOrArgChange: true,
            refetchOnFocus: false,
            refetchOnReconnect: true,
        }
    );

    const connection = connectionQuery.currentData;

    const connected =
        Boolean(activeMachineId) &&
        Boolean(connection?.configured) &&
        Boolean(connection?.connected) &&
        !connectionQuery.isError;

    const checkingConnection =
        Boolean(activeMachineId) &&
        connectionQuery.isFetching;

    const connectionError =
        connectionQuery.isError
            ? getFileManagerError(
                connectionQuery.error,
                "Unable to verify SFTP connection"
            )
            : undefined;

    // ========================================================
    // MACHINE SELECTION
    // ========================================================

    const handleMachineChange = (
        nextMachineId: string
    ) => {

        if (
            machineId ||
            nextMachineId === activeMachineId
        ) {
            return;
        }

        dispatch(
            setSelectedFileMachine(nextMachineId)
        );
    };

    // ========================================================
    // RECONNECT
    // ========================================================

    const handleReconnect = () => {

        if (
            !activeMachineId ||
            connectionQuery.isFetching
        ) {
            return;
        }

        void connectionQuery.refetch();
    };

    // ========================================================
    // CONNECTION BADGE
    // ========================================================

    const renderConnectionBadge = () => {

        if (!activeMachineId) {
            return null;
        }

        if (checkingConnection) {

            return (
                <Badge
                    variant="outline"
                    className="gap-1.5"
                >
                    <Loader2 className="size-3 animate-spin" />
                    Checking SFTP
                </Badge>
            );
        }

        if (connected) {

            return (
                <Badge
                    variant="outline"
                    className={cn(
                        "gap-1.5",
                        "border-emerald-500/30",
                        "bg-emerald-500/10",
                        "text-emerald-700",
                        "dark:text-emerald-400"
                    )}
                >
                    <Wifi className="size-3" />
                    Connected
                </Badge>
            );
        }

        return (
            <Badge
                variant="outline"
                className={cn(
                    "gap-1.5",
                    "border-amber-500/30",
                    "bg-amber-500/10",
                    "text-amber-700",
                    "dark:text-amber-400"
                )}
            >
                <WifiOff className="size-3" />

                {connection?.configured === false
                    ? "Not configured"
                    : "Disconnected"}
            </Badge>
        );
    };

    // ========================================================
    // EXPLORER
    // ========================================================

    return (
        <section
            className={cn(
                "flex min-h-0 min-w-0 flex-1 flex-col",
                "overflow-hidden bg-background",
                !embedded && "rounded-lg border"
            )}
        >

            {/* Explorer header */}

            <div className="flex flex-wrap items-center justify-between gap-3 border-b px-3 py-2.5">

                <div className="flex min-w-0 items-center gap-2.5">

                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-muted/30">

                        <FolderOpen className="size-5 text-primary" />

                    </div>

                    <div className="min-w-0">

                        <h2 className="truncate text-sm font-semibold">
                            File Manager
                        </h2>

                        <p className="truncate text-[11px] text-muted-foreground">
                            Browse and manage remote files over SFTP
                        </p>

                    </div>

                </div>

                {/* Header actions */}

                <div className="flex flex-wrap items-center gap-2">

                    {showMachineSelector && (

                        <FileManagerMachineSelector
                            machines={machines}
                            selectedMachineId={
                                activeMachineId || null
                            }
                            loading={machinesQuery.isFetching}
                            disabled={Boolean(machineId)}
                            onChange={handleMachineChange}
                        />

                    )}

                    {renderConnectionBadge()}

                    <FileTransferIndicator />

                    <Button
                        variant="outline"
                        size="icon"
                        className="size-8"
                        disabled={
                            !activeMachineId ||
                            checkingConnection
                        }
                        title="Reconnect SFTP"
                        aria-label="Reconnect SFTP"
                        onClick={handleReconnect}
                    >

                        <RefreshCw
                            className={cn(
                                "size-3.5",
                                checkingConnection &&
                                    "animate-spin"
                            )}
                        />

                    </Button>

                </div>

            </div>

            {/* Machine API error */}

            {showMachineSelector &&
                machinesQuery.isError && (

                    <div className="flex items-center justify-between gap-2 border-b bg-destructive/5 px-3 py-2">

                        <p className="text-xs text-destructive">

                            {getFileManagerError(
                                machinesQuery.error,
                                "Unable to load machines"
                            )}

                        </p>

                        <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs"
                            onClick={() => {
                                void machinesQuery.refetch();
                            }}
                        >
                            Retry
                        </Button>

                    </div>

                )}

            {/* Explorer content */}

            <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">

                {connected ? (

                    <FileManagerWorkspace
                        key={activeMachineId}
                        machineId={activeMachineId}
                        homePath={connection?.homePath || "/"}
                        rootPath="/"
                        initialPath={initialPath}
                        embedded={embedded}
                    />

                ) : (

                    <FileManagerConnectionState
                        machineId={
                            activeMachineId || undefined
                        }
                        connection={connection}
                        loading={
                            checkingConnection &&
                            !connection
                        }
                        error={connectionError}
                        onRetry={handleReconnect}
                    />

                )}

            </div>

        </section>
    );
}