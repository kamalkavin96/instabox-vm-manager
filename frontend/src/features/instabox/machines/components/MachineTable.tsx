import type { ReactNode } from "react";

import {
    Server,
    Activity,
    Layers,
    Cpu,
    MemoryStick,
    HardDrive,
    Building2,
    CreditCard,
    ShieldCheck,
    ShieldOff,
    Clock3,
    CircleCheck,
    Circle,
    CircleHelp,
    MoreHorizontal,
    ArrowUpRight,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import type { Machine } from "../types/machine.types";

import {
    formatMemory,
    formatDisk,
    formatDateTime,
} from "../utils/machine.utils";

import MachineNameCell from "./MachineNameCell";
import MachineStatusBadge from "./MachineStatusBadge";


// ======================================================
// Table Column Configuration
// ======================================================

interface ColumnDefinition {
    key: string;
    label: string;
    icon: LucideIcon;
    className?: string;
}

const COLUMNS: ColumnDefinition[] = [
    {
        key: "machine",
        label: "Machine",
        icon: Server,
        className: "min-w-[280px]",
    },
    {
        key: "state",
        label: "State",
        icon: Activity,
    },
    {
        key: "template",
        label: "Template",
        icon: Layers,
    },
    {
        key: "cpu",
        label: "CPU",
        icon: Cpu,
    },
    {
        key: "memory",
        label: "Memory",
        icon: MemoryStick,
    },
    {
        key: "disk",
        label: "Disk (R/P)",
        icon: HardDrive,
    },
    {
        key: "runtime",
        label: "Runtime",
        icon: Activity,
    },
    {
        key: "organization",
        label: "Organization",
        icon: Building2,
    },
    {
        key: "plan",
        label: "Plan",
        icon: CreditCard,
    },
    {
        key: "vault",
        label: "Vault",
        icon: ShieldCheck,
    },
    {
        key: "syncedAt",
        label: "Last Synced",
        icon: Clock3,
    },
];

const COLUMN_COUNT = COLUMNS.length + 1;

const EMPTY_MACHINES: Machine[] = [];


// ======================================================
// Reusable Table Value
// ======================================================

interface TableValueProps {
    icon?: LucideIcon;
    children: ReactNode;
    iconClassName?: string;
    className?: string;
}

function TableValue({
    icon: Icon,
    children,
    iconClassName,
    className,
}: Readonly<TableValueProps>) {

    return (
        <div
            className={cn(
                "inline-flex items-center gap-1.5",
                "whitespace-nowrap text-xs",
                "text-foreground",
                className
            )}
        >

            {Icon && (
                <Icon
                    className={cn(
                        "size-3.5 shrink-0",
                        "text-muted-foreground",
                        iconClassName
                    )}
                />
            )}

            {children}

        </div>
    );
}


// ======================================================
// Machine Table
// ======================================================

interface MachineTableProps {
    machines: Machine[];
    loading?: boolean;
}

export default function MachineTable({
    machines = EMPTY_MACHINES,
    loading = false,
}: Readonly<MachineTableProps>) {

    const navigate = useNavigate();

    const machineList = Array.isArray(machines)
        ? machines
        : EMPTY_MACHINES;

    const openMachine = (id: string) => {
        navigate(`/instabox/machines/${id}`);
    };

    return (
        <div className="
            min-w-0 overflow-hidden rounded-md
            border border-border bg-card
        ">

            <Table>

                {/* Table Header */}
                <TableHeader className="bg-muted/50">

                    <TableRow className="hover:bg-transparent">

                        {COLUMNS.map((column) => {

                            const Icon = column.icon;

                            return (
                                <TableHead
                                    key={column.key}
                                    className={cn(
                                        "h-10 whitespace-nowrap",
                                        "text-xs font-semibold",
                                        column.className
                                    )}
                                >

                                    <div className="flex items-center gap-2">

                                        <Icon className="
                                            size-4 shrink-0
                                            text-muted-foreground
                                        " />

                                        {column.label}

                                    </div>

                                </TableHead>
                            );
                        })}

                        <TableHead className="w-12">

                            <span className="sr-only">
                                Actions
                            </span>

                        </TableHead>

                    </TableRow>

                </TableHeader>

                <TableBody>

                    {/* Loading State */}
                    {loading &&
                        Array.from(
                            { length: 6 },
                            (_, rowIndex) => (

                                <TableRow key={`loading-${rowIndex}`}>

                                    {Array.from(
                                        { length: COLUMN_COUNT },
                                        (_, columnIndex) => (

                                            <TableCell
                                                key={columnIndex}
                                                className="py-3"
                                            >

                                                <Skeleton className="h-7 w-full min-w-12" />

                                            </TableCell>

                                        )
                                    )}

                                </TableRow>

                            )
                        )
                    }

                    {/* Empty State */}
                    {!loading && machineList.length === 0 && (

                        <TableRow>

                            <TableCell colSpan={COLUMN_COUNT}>

                                <div className="
                                    flex min-h-64 flex-col
                                    items-center justify-center gap-3
                                ">

                                    <div className="
                                        flex size-12 items-center
                                        justify-center rounded-md
                                        bg-muted text-muted-foreground
                                    ">

                                        <Server className="size-6" />

                                    </div>

                                    <h3 className="font-semibold">
                                        No machines found
                                    </h3>

                                    <p className="text-sm text-muted-foreground">
                                        No machines match the current view.
                                    </p>

                                </div>

                            </TableCell>

                        </TableRow>

                    )}

                    {/* Machine Rows */}
                    {!loading && machineList.map((machine) => (

                        <TableRow
                            key={machine.id}
                            onClick={() => openMachine(machine.machineId)}
                            className="
                                cursor-pointer
                                transition-colors
                                hover:bg-muted/50
                            "
                        >

                            {/* 1. Machine */}
                            {/* Coloured icon, neutral name and ID */}

                            <TableCell className="py-3">

                                <MachineNameCell machine={machine} />

                            </TableCell>


                            {/* 2. State */}
                            {/* Dynamic semantic colours */}

                            <TableCell>

                                <div className="space-y-1">

                                    <MachineStatusBadge
                                        state={machine.state}
                                    />

                                    {machine.desiredState &&
                                        machine.desiredState.toLowerCase() !==
                                        machine.state?.toLowerCase() && (

                                            <div className="
                                                text-[11px]
                                                text-muted-foreground
                                            ">

                                                Desired: {machine.desiredState}

                                            </div>

                                        )}

                                </div>

                            </TableCell>


                            {/* 3. Template */}
                            {/* Neutral */}

                            <TableCell>

                                <div className="flex items-center gap-2">

                                    <Layers className="
                                        size-4 shrink-0
                                        text-muted-foreground
                                    " />

                                    <div className="min-w-0">

                                        <div className="
                                            text-xs font-medium
                                            text-foreground
                                        ">

                                            {machine.templateId || "-"}

                                        </div>

                                        {machine.templateVersion && (

                                            <div className="
                                                text-[11px]
                                                text-muted-foreground
                                            ">

                                                {machine.templateVersion}

                                            </div>

                                        )}

                                    </div>

                                </div>

                            </TableCell>


                            {/* 4. CPU */}
                            {/* Neutral */}

                            <TableCell>

                                <TableValue icon={Cpu}>

                                    {machine.vcpus != null
                                        ? `${machine.vcpus} vCPU`
                                        : "-"}

                                </TableValue>

                            </TableCell>


                            {/* 5. Memory */}
                            {/* Neutral */}

                            <TableCell>

                                <TableValue icon={MemoryStick}>

                                    {formatMemory(machine.memMiB)}

                                </TableValue>

                            </TableCell>


                            {/* 6. Disk */}
                            {/* Neutral */}

                            <TableCell>

                                <TableValue icon={HardDrive}>

                                    {formatDisk(
                                        machine.rootDiskGiB,
                                        machine.persistentDiskGiB
                                    )}

                                </TableValue>

                            </TableCell>


                            {/* 7. Runtime */}
                            {/* Semantic colour */}

                            <TableCell>

                                {machine.runtimeReady === true ? (

                                    <TableValue
                                        icon={CircleCheck}
                                        iconClassName="
                                            text-emerald-600
                                            dark:text-emerald-400
                                        "
                                        className="
                                            font-medium
                                            text-emerald-700
                                            dark:text-emerald-400
                                        "
                                    >

                                        Ready

                                    </TableValue>

                                ) : machine.runtimeReady === false ? (

                                    <TableValue
                                        icon={Circle}
                                        className="text-muted-foreground"
                                    >

                                        Not Ready

                                    </TableValue>

                                ) : (

                                    <TableValue
                                        icon={CircleHelp}
                                        className="text-muted-foreground"
                                    >

                                        Unknown

                                    </TableValue>

                                )}

                            </TableCell>


                            {/* 8. Organization */}
                            {/* Neutral */}

                            <TableCell>

                                <div className="flex items-center gap-1.5">

                                    <Building2 className="
                                        size-3.5 shrink-0
                                        text-muted-foreground
                                    " />

                                    <span
                                        title={machine.organizationId ?? undefined}
                                        className="
                                            max-w-[140px] truncate
                                            font-mono text-xs
                                            text-muted-foreground
                                        "
                                    >

                                        {machine.organizationId || "-"}

                                    </span>

                                </div>

                            </TableCell>


                            {/* 9. Plan */}
                            {/* Neutral */}

                            <TableCell>

                                <span className="
                                    inline-flex items-center
                                    rounded-sm border border-border
                                    bg-muted/50 px-2 py-0.5
                                    text-[11px] font-medium
                                    text-foreground
                                ">

                                    {machine.free === true
                                        ? "FREE"
                                        : machine.free === false
                                            ? "NON-FREE"
                                            : "UNKNOWN"}

                                </span>

                            </TableCell>


                            {/* 10. Vault */}
                            {/* Semantic colour */}

                            <TableCell>

                                {machine.vault === true ? (

                                    <TableValue
                                        icon={ShieldCheck}
                                        iconClassName="
                                            text-emerald-600
                                            dark:text-emerald-400
                                        "
                                        className="
                                            font-medium
                                            text-emerald-700
                                            dark:text-emerald-400
                                        "
                                    >

                                        Enabled

                                    </TableValue>

                                ) : machine.vault === false ? (

                                    <TableValue
                                        icon={ShieldOff}
                                        className="text-muted-foreground"
                                    >

                                        Disabled

                                    </TableValue>

                                ) : (

                                    <TableValue
                                        icon={CircleHelp}
                                        className="text-muted-foreground"
                                    >

                                        Unknown

                                    </TableValue>

                                )}

                            </TableCell>


                            {/* 11. Last Synced */}
                            {/* Neutral */}

                            <TableCell>

                                <TableValue
                                    icon={Clock3}
                                    className="text-muted-foreground"
                                >

                                    {formatDateTime(machine.syncedAt)}

                                </TableValue>

                            </TableCell>


                            {/* 12. Actions */}

                            <TableCell
                                className="text-right"
                                onClick={(event) =>
                                    event.stopPropagation()
                                }
                            >

                                <DropdownMenu>

                                    <DropdownMenuTrigger asChild>

                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="
                                                size-8
                                                text-muted-foreground
                                                hover:text-foreground
                                            "
                                            aria-label={`Actions for ${machine.name || machine.machineId}`}
                                        >

                                            <MoreHorizontal className="size-4" />

                                        </Button>

                                    </DropdownMenuTrigger>

                                    <DropdownMenuContent align="end">

                                        <DropdownMenuItem
                                            onClick={() =>
                                                openMachine(machine.machineId)
                                            }
                                        >

                                            <ArrowUpRight className="
                                                size-4
                                                text-muted-foreground
                                            " />

                                            Manage Machine

                                        </DropdownMenuItem>

                                    </DropdownMenuContent>

                                </DropdownMenu>

                            </TableCell>

                        </TableRow>

                    ))}

                </TableBody>

            </Table>

        </div>
    );
}