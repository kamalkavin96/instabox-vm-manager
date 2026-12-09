import {
    useMemo,
    useState,
} from "react";

import {
    Server,
    Search,
    ChevronsUpDown,
    Check,
    Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";

import { cn } from "@/lib/utils";

export interface FileManagerMachineOption {

    machineId: string;

    name: string;

    organizationName?: string;

    state?: string;
}

interface FileManagerMachineSelectorProps {

    machines: FileManagerMachineOption[];

    selectedMachineId?: string | null;

    loading?: boolean;

    disabled?: boolean;

    onChange: (machineId: string) => void;
}

function getStateColor(state?: string): string {

    switch (state?.toLowerCase()) {

        case "running":
        case "started":
        case "online":
            return "bg-emerald-500";

        case "paused":
        case "suspended":
            return "bg-amber-500";

        case "stopped":
        case "offline":
        case "failed":
            return "bg-red-500";

        default:
            return "bg-muted-foreground";
    }
}

export default function FileManagerMachineSelector({
    machines,
    selectedMachineId,
    loading = false,
    disabled = false,
    onChange,
}: FileManagerMachineSelectorProps) {

    const [open, setOpen] = useState(false);

    const [search, setSearch] = useState("");

    const selected = machines.find(
        (machine) =>
            machine.machineId === selectedMachineId
    );

    const filteredMachines = useMemo(() => {

        const query = search.trim().toLowerCase();

        if (!query) return machines;

        return machines.filter((machine) =>

            machine.name.toLowerCase().includes(query) ||

            machine.machineId.toLowerCase().includes(query) ||

            machine.organizationName
                ?.toLowerCase()
                .includes(query)
        );

    }, [machines, search]);

    return (
        <Popover
            open={open}
            onOpenChange={(value) => {

                setOpen(value);

                if (!value) {
                    setSearch("");
                }
            }}
        >

            <PopoverTrigger asChild>

                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    disabled={disabled || loading}
                    className="h-9 w-full justify-between gap-2 sm:w-64"
                >

                    <div className="flex min-w-0 items-center gap-2">

                        {loading ? (

                            <Loader2 className="size-4 shrink-0 animate-spin" />

                        ) : (

                            <Server className="size-4 shrink-0 text-muted-foreground" />

                        )}

                        <span className="truncate text-xs">

                            {loading
                                ? "Loading machines..."
                                : selected?.name || "Select machine"}

                        </span>

                        {selected && (

                            <span
                                title={selected.state || "Unknown"}
                                className={cn(
                                    "size-2 shrink-0 rounded-full",
                                    getStateColor(selected.state)
                                )}
                            />

                        )}

                    </div>

                    <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />

                </Button>

            </PopoverTrigger>

            <PopoverContent
                align="end"
                className="w-80 p-0"
            >

                <div className="border-b p-2">

                    <div className="relative">

                        <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                        <Input
                            autoFocus
                            value={search}
                            placeholder="Search machines..."
                            aria-label="Search machines"
                            className="h-8 pl-8 text-xs"
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                        />

                    </div>

                </div>

                <div className="max-h-80 overflow-y-auto p-1">

                    {!filteredMachines.length && (

                        <div className="p-5 text-center text-xs text-muted-foreground">
                            No machines found
                        </div>

                    )}

                    {filteredMachines.map((machine) => {

                        const active =
                            machine.machineId === selectedMachineId;

                        return (

                            <button
                                key={machine.machineId}
                                type="button"
                                onClick={() => {

                                    onChange(machine.machineId);

                                    setOpen(false);

                                    setSearch("");
                                }}
                                className={cn(
                                    "flex w-full items-center gap-3 rounded-md p-2.5 text-left",
                                    "hover:bg-muted",
                                    active && "bg-primary/5"
                                )}
                            >

                                <div className="flex size-8 shrink-0 items-center justify-center rounded-md border bg-muted/30">

                                    <Server className="size-4 text-muted-foreground" />

                                </div>

                                <div className="min-w-0 flex-1">

                                    <p className="truncate text-xs font-medium">
                                        {machine.name}
                                    </p>

                                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                                        {machine.organizationName ||
                                            machine.machineId}
                                    </p>

                                </div>

                                <span
                                    title={machine.state || "Unknown"}
                                    className={cn(
                                        "size-2 shrink-0 rounded-full",
                                        getStateColor(machine.state)
                                    )}
                                />

                                {active && (

                                    <Check className="size-4 shrink-0 text-primary" />

                                )}

                            </button>
                        );
                    })}

                </div>

                <div className="border-t px-3 py-2 text-[11px] text-muted-foreground">

                    {filteredMachines.length} of {machines.length} machines

                </div>

            </PopoverContent>

        </Popover>
    );
}