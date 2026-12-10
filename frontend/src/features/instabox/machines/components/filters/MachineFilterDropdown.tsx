import { useState } from "react";

import {
    ChevronDown,
    Check,
    Search,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";

import { cn } from "@/lib/utils";

import type {
    MachineFilterOption,
} from "../../types/machineFilter.types";


interface Props {

    label: string;

    options: MachineFilterOption[];

    selected: string[];

    onToggle: (value: string) => void;

    onClear: () => void;
}


export default function MachineFilterDropdown({
    label,
    options,
    selected,
    onToggle,
    onClear,
}: Readonly<Props>) {

    const [search, setSearch] = useState("");

    const [open, setOpen] = useState(false);

    const filteredOptions = options.filter(
        (option) =>
            option.label.toLowerCase().includes(
                search.trim().toLowerCase()
            )
    );

    const active = selected.length > 0;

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
                    size="sm"
                    className={cn(
                        "h-9 gap-2 font-normal",

                        active &&
                        "border-primary/40 bg-primary/5 text-primary"
                    )}
                >

                    {label}

                    {active && (

                        <span className="
                            flex min-w-5 items-center
                            justify-center rounded-sm
                            bg-primary/10 px-1
                            text-xs font-semibold
                            text-primary
                        ">

                            {selected.length}

                        </span>

                    )}

                    <ChevronDown className="
                        size-3.5 opacity-60
                    " />

                </Button>

            </PopoverTrigger>


            <PopoverContent
                align="start"
                className="w-64 p-0"
            >

                {/* Header */}

                <div className="
                    flex items-center justify-between
                    border-b border-border px-3 py-2
                ">

                    <span className="text-sm font-semibold">

                        {label}

                    </span>

                    {active && (

                        <button
                            type="button"
                            onClick={onClear}
                            className="
                                text-xs text-primary
                                hover:underline
                            "
                        >

                            Clear

                        </button>

                    )}

                </div>


                {/* Search */}

                <div className="border-b border-border p-2">

                    <div className="relative">

                        <Search className="
                            absolute left-2.5 top-1/2
                            size-3.5 -translate-y-1/2
                            text-muted-foreground
                        " />

                        <input
                            type="text"
                            aria-label={`Search ${label}`}
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                            placeholder={`Search ${label.toLowerCase()}...`}
                            className="
                                h-8 w-full rounded-md
                                border border-input
                                bg-background pl-8 pr-2
                                text-xs outline-none
                                focus:ring-1 focus:ring-primary
                            "
                        />

                    </div>

                </div>


                {/* Options */}

                <div className="
                    max-h-64 overflow-y-auto p-1
                ">

                    {filteredOptions.length === 0 && (

                        <p className="
                            px-3 py-5 text-center
                            text-xs text-muted-foreground
                        ">

                            No options found

                        </p>

                    )}

                    {filteredOptions.map((option) => {

                        const checked =
                            selected.includes(option.value);

                        return (

                            <button
                                key={option.value}
                                type="button"
                                role="checkbox"
                                aria-checked={checked}
                                onClick={() =>
                                    onToggle(option.value)
                                }
                                className="
                                    flex w-full items-center
                                    gap-2 rounded-sm px-2 py-2
                                    text-left text-sm
                                    hover:bg-muted
                                    focus-visible:outline-none
                                    focus-visible:ring-2
                                    focus-visible:ring-ring
                                "
                            >

                                <span
                                    className={cn(
                                        "flex size-4 shrink-0",
                                        "items-center justify-center",
                                        "rounded-sm border",

                                        checked
                                            ? "border-primary bg-primary text-primary-foreground"
                                            : "border-input"
                                    )}
                                >

                                    {checked && (
                                        <Check className="size-3" />
                                    )}

                                </span>

                                <span
                                    className="min-w-0 flex-1 truncate"
                                    title={option.label}
                                >

                                    {option.label}

                                </span>

                                {option.count !== undefined && (

                                    <span className="
                                        text-xs tabular-nums
                                        text-muted-foreground
                                    ">

                                        {option.count}

                                    </span>

                                )}

                            </button>

                        );

                    })}

                </div>


                {/* Footer */}

                <div className="
                    border-t border-border px-3 py-2
                    text-xs text-muted-foreground
                ">

                    {selected.length} selected

                </div>

            </PopoverContent>

        </Popover>

    );
}