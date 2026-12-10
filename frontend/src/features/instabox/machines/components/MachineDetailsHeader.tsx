import { useRef } from "react";

import {
    Server,
    ArrowLeft,
    RefreshCw,
    Play,
    Square,
    Pause,
    Loader2,
} from "lucide-react";

import { Link } from "react-router-dom";
import { toast } from "sonner";

import AppPageHeader from "@/components/common/AppPageHeader";
import AppCopyButton from "@/components/common/AppCopyButton";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import MachineStatusBadge from "./MachineStatusBadge";

import type { Machine } from "../types/machine.types";

import {
    MACHINE_LIST_PATH,
} from "../constants/machine.constants";

import {
    useStartMachineMutation,
    useStopMachineMutation,
    useSuspendMachineMutation,
    useResumeMachineMutation,
} from "../services/machineLifecycleApi";

import {
    getInstaboxApiError,
    formatRetryDuration,
} from "../../utils/instaboxApiError";

interface Props {
    machine: Machine;
    fetching?: boolean;
    onRefresh: () => void;
}

type LifecycleAction =
    | "start"
    | "stop"
    | "suspend"
    | "resume";

export default function MachineDetailsHeader({
    machine,
    fetching = false,
    onRefresh,
}: Readonly<Props>) {

    // Lifecycle mutations

    const [
        startMachine,
        { isLoading: starting },
    ] = useStartMachineMutation();

    const [
        stopMachine,
        { isLoading: stopping },
    ] = useStopMachineMutation();

    const [
        suspendMachine,
        { isLoading: suspending },
    ] = useSuspendMachineMutation();

    const [
        resumeMachine,
        { isLoading: resuming },
    ] = useResumeMachineMutation();

    const actionLock = useRef(false);

    // Machine state

    const state = machine.state
        ?.trim()
        .toLowerCase() ?? "";

    const isRunning = [
        "running",
        "ready",
        "active",
    ].includes(state);

    const isStopped = state === "stopped";

    const isSuspended = [
        "suspended",
        "paused",
    ].includes(state);

    const isTransitioning = [
        "starting",
        "stopping",
        "suspending",
        "resuming",
        "creating",
        "pending",
    ].includes(state);

    const lifecycleLoading =
        starting ||
        stopping ||
        suspending ||
        resuming;

    const lifecycleDisabled =
        lifecycleLoading ||
        isTransitioning ||
        fetching;

    // Lifecycle handler

    const handleLifecycle = async (
        action: LifecycleAction
    ) => {

        if (
            lifecycleDisabled ||
            actionLock.current
        ) {
            return;
        }

        actionLock.current = true;

        try {

            switch (action) {

                case "start":

                    await startMachine({
                        machineId: machine.machineId,
                    }).unwrap();

                    break;

                case "stop":

                    await stopMachine({
                        machineId: machine.machineId,
                    }).unwrap();

                    break;

                case "suspend":

                    await suspendMachine(
                        machine.machineId
                    ).unwrap();

                    break;

                case "resume":

                    await resumeMachine(
                        machine.machineId
                    ).unwrap();

                    break;
            }

            toast.success(
                `Machine ${action} request accepted`,
                {
                    description:
                        machine.name || machine.machineId,
                }
            );

            // RTK Query automatically refreshes
            // invalidated machine queries.

        } catch (error) {

            const apiError = getInstaboxApiError(error);

            if (apiError.code === "machine_cooldown") {

                const retryAfter =
                    apiError.retryAfterSeconds ?? 0;

                toast.warning("Machine is cooling down", {

                    description: retryAfter > 0
                        ? `You can retry after ${formatRetryDuration(retryAfter)}.`
                        : apiError.message,

                    duration: 10000,
                });

                return;
            }

            toast.error(`Failed to ${action} machine`, {

                description: apiError.message,

                duration: 8000,
            });

        } finally {

            actionLock.current = false;
        }
    };

    return (
        <AppPageHeader

            className="mb-2 shrink-0 pb-2"

            bordered={false}

            title={machine.name || "Unnamed Machine"}

            icon={
                <div className="
                    flex size-9 shrink-0
                    items-center justify-center
                    rounded-md border
                    border-blue-200 bg-blue-50
                    text-blue-600
                    dark:border-blue-900
                    dark:bg-blue-950/50
                    dark:text-blue-400
                ">
                    <Server className="size-5" />
                </div>
            }

            badge={
                <MachineStatusBadge
                    state={machine.state}
                />
            }

            breadcrumb={
                <div className="
                    flex flex-wrap items-center gap-2
                    text-xs text-muted-foreground
                ">
                    <span>Instabox</span>

                    <span>/</span>

                    <Link
                        to={MACHINE_LIST_PATH}
                        className="hover:text-primary hover:underline"
                    >
                        Virtual Machines
                    </Link>

                    <span>/</span>

                    <span className="text-foreground">
                        {machine.name || machine.machineId}
                    </span>
                </div>
            }

            metadata={
                <div className="flex min-w-0 items-center gap-1">

                    <span className="
                        break-all font-mono text-xs
                        text-muted-foreground
                    ">
                        {machine.machineId}
                    </span>

                    <AppCopyButton
                        value={machine.machineId}
                        label="Machine ID"
                    />

                </div>
            }

            actions={
                <>

                    {/* Back */}

                    <Button
                        variant="outline"
                        size="sm"
                        asChild
                    >
                        <Link to={MACHINE_LIST_PATH}>
                            <ArrowLeft className="size-4" />
                            Back
                        </Link>
                    </Button>

                    {/* Start Machine */}

                    {isStopped && (
                        <Button
                            size="sm"
                            variant="outline"
                            disabled={lifecycleDisabled}
                            onClick={() =>
                                handleLifecycle("start")
                            }
                            className="
                                text-emerald-600
                                hover:text-emerald-700
                                dark:text-emerald-400
                            "
                        >
                            {starting ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : (
                                <Play className="size-4" />
                            )}

                            {starting ? "Starting..." : "Start"}
                        </Button>
                    )}

                    {/* Stop Machine */}

                    {isRunning && (
                        <Button
                            size="sm"
                            variant="outline"
                            disabled={lifecycleDisabled}
                            onClick={() =>
                                handleLifecycle("stop")
                            }
                            className="
                                text-red-600
                                hover:text-red-700
                                dark:text-red-400
                            "
                        >
                            {stopping ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : (
                                <Square className="size-4" />
                            )}

                            {stopping ? "Stopping..." : "Stop"}
                        </Button>
                    )}

                    {/* Suspend Machine */}

                    {isRunning && (
                        <Button
                            size="sm"
                            variant="outline"
                            disabled={lifecycleDisabled}
                            onClick={() =>
                                handleLifecycle("suspend")
                            }
                            className="
                                text-amber-600
                                hover:text-amber-700
                                dark:text-amber-400
                            "
                        >
                            {suspending ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : (
                                <Pause className="size-4" />
                            )}

                            {suspending
                                ? "Suspending..."
                                : "Suspend"}
                        </Button>
                    )}

                    {/* Resume Machine */}

                    {isSuspended && (
                        <Button
                            size="sm"
                            variant="outline"
                            disabled={lifecycleDisabled}
                            onClick={() =>
                                handleLifecycle("resume")
                            }
                            className="
                                text-emerald-600
                                hover:text-emerald-700
                                dark:text-emerald-400
                            "
                        >
                            {resuming ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : (
                                <Play className="size-4" />
                            )}

                            {resuming ? "Resuming..." : "Resume"}
                        </Button>
                    )}

                    {/* Transition Status */}

                    {isTransitioning && (
                        <Button
                            size="sm"
                            variant="outline"
                            disabled
                            className="capitalize"
                        >
                            <Loader2 className="size-4 animate-spin" />

                            {state}...
                        </Button>
                    )}

                    {/* Refresh */}

                    <Button
                        size="sm"
                        variant="outline"
                        disabled={fetching || lifecycleLoading}
                        onClick={onRefresh}
                    >
                        <RefreshCw
                            className={cn(
                                "size-4 text-primary",
                                fetching && "animate-spin"
                            )}
                        />

                        Refresh
                    </Button>

                    {/* Sync All */}

                    <Button
                        size="sm"
                        variant="outline"
                        disabled={fetching || lifecycleLoading}
                        onClick={onRefresh}
                    >
                        <RefreshCw
                            className={cn(
                                "size-4 text-primary",
                                fetching && "animate-spin"
                            )}
                        />

                        Sync All
                    </Button>
                </>
            }
        />
    );
}