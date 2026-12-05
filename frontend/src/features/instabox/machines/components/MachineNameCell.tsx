import { Server } from "lucide-react";
import { Link } from "react-router-dom";

import { cn } from "@/lib/utils";

import AppCopyButton from "@/components/common/AppCopyButton";

import type { Machine } from "../types/machine.types";

const MACHINE_ACCENTS = [

    // Blue
    `
        bg-blue-50 text-blue-600 border-blue-200
        dark:bg-blue-950/50 dark:text-blue-400
        dark:border-blue-900
    `,

    // Emerald
    `
        bg-emerald-50 text-emerald-600 border-emerald-200
        dark:bg-emerald-950/50 dark:text-emerald-400
        dark:border-emerald-900
    `,

    // Violet
    `
        bg-violet-50 text-violet-600 border-violet-200
        dark:bg-violet-950/50 dark:text-violet-400
        dark:border-violet-900
    `,

    // Cyan
    `
        bg-cyan-50 text-cyan-600 border-cyan-200
        dark:bg-cyan-950/50 dark:text-cyan-400
        dark:border-cyan-900
    `,

    // Orange
    `
        bg-orange-50 text-orange-600 border-orange-200
        dark:bg-orange-950/50 dark:text-orange-400
        dark:border-orange-900
    `,

    // Pink
    `
        bg-pink-50 text-pink-600 border-pink-200
        dark:bg-pink-950/50 dark:text-pink-400
        dark:border-pink-900
    `,

];

interface MachineNameCellProps {
    machine: Machine;
}

export default function MachineNameCell({
    machine,
}: Readonly<MachineNameCellProps>) {

    const accent =
        MACHINE_ACCENTS[
            Math.abs(machine.id) % MACHINE_ACCENTS.length
        ] ?? MACHINE_ACCENTS[0];

    return (
        <div className="flex min-w-0 items-center gap-3">

            {/* Coloured VM Icon */}
            <div
                className={cn(
                    "flex size-9 shrink-0",
                    "items-center justify-center",
                    "rounded-md border",
                    accent
                )}
            >

                <Server className="size-4" />

            </div>

            {/* Machine Information */}
            <div className="min-w-0">

                {/* Machine Name - Neutral Colour */}
                <Link
                    to={`/instabox/machines/${machine.machineId}`}
                    onClick={(event) =>
                        event.stopPropagation()
                    }
                    className="
                        block w-fit
                        text-sm font-semibold
                        text-foreground
                        hover:underline
                    "
                >

                    {machine.name || "Unnamed Machine"}

                </Link>

                {/* Machine ID - Muted Colour */}
                <div
                    className="flex items-center gap-1"
                    onClick={(event) =>
                        event.stopPropagation()
                    }
                >

                    <span
                        title={machine.machineId}
                        className="
                            max-w-[280px]
                            select-text truncate
                            font-mono text-[11px]
                            text-muted-foreground
                        "
                    >

                        {machine.machineId || "-"}

                    </span>

                    <AppCopyButton
                        value={machine.machineId ?? ""}
                        label="Machine ID"
                    />

                </div>

            </div>

        </div>
    );
}