import {
    Server,
    ArrowLeft,
    RefreshCw,
} from "lucide-react";

import { Link } from "react-router-dom";

import AppPageHeader from "@/components/common/AppPageHeader";
import AppCopyButton from "@/components/common/AppCopyButton";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import MachineStatusBadge from "./MachineStatusBadge";

import type { Machine } from "../types/machine.types";

import {
    MACHINE_LIST_PATH,
} from "../constants/machine.constants";

interface Props {
    machine: Machine;
    fetching?: boolean;
    onRefresh: () => void;
}

export default function MachineDetailsHeader({
    machine,
    fetching = false,
    onRefresh,
}: Readonly<Props>) {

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

                    <Button
                        size="sm"
                        variant="outline"
                        disabled={fetching}
                        onClick={onRefresh}
                    >
                        <RefreshCw className={cn(
                            "size-4 text-primary",
                            fetching && "animate-spin"
                        )} />

                        Refresh
                    </Button>

                    <Button
                        size="sm"
                        variant="outline"
                        disabled={fetching}
                        onClick={onRefresh}
                    >
                        <RefreshCw className={cn(
                            "size-4 text-primary",
                            fetching && "animate-spin"
                        )} />

                        Sync All
                    </Button>
                </>
            }
        />
    );
}