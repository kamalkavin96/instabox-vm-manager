import { useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";

import { cn } from "@/lib/utils";
import type { PortFilterOption } from "../types/port.types";

interface Props {
    label: string;
    placeholder?: string;
    options: PortFilterOption[];
    value: string[];
    onChange: (value: string[]) => void;
    className?: string;
}

export default function PortMultiSelect({
    label,
    placeholder = "All",
    options,
    value,
    onChange,
    className,
}: Readonly<Props>) {
    const [search, setSearch] = useState("");

    const selected = useMemo(() => new Set(value), [value]);

    const visibleOptions = useMemo(() => {
        const query = search.trim().toLowerCase();

        return options.filter((option) =>
            option.label.toLowerCase().includes(query)
        );
    }, [options, search]);

    const allSelected =
        options.length > 0 &&
        options.every((option) => selected.has(option.value));

    const summary =
        value.length === 0
            ? placeholder
            : value.length === 1
                ? options.find((option) => option.value === value[0])
                    ?.label ?? value[0]
                : `${value.length} selected`;

    function toggleValue(option: string) {
        onChange(
            selected.has(option)
                ? value.filter((item) => item !== option)
                : [...value, option]
        );
    }

    return (
        <Popover onOpenChange={(open) => {
            if (!open) setSearch("");
        }}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    className={cn(
                        "h-9 min-w-0 justify-between gap-2 font-normal",
                        value.length > 0 && "border-primary/50",
                        className
                    )}
                >
                    <span className="min-w-0 truncate text-xs">
                        <span className="text-muted-foreground">
                            {label}:
                        </span>{" "}
                        <span className="font-medium">
                            {summary}
                        </span>
                    </span>

                    <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
                </Button>
            </PopoverTrigger>

            <PopoverContent
                align="start"
                className="w-72 p-0"
            >
                <div className="border-b p-2">
                    <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />

                        <Input
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                            placeholder={`Search ${label.toLowerCase()}...`}
                            className="h-8 pl-8 text-xs"
                        />
                    </div>
                </div>

                <div className="flex items-center justify-between border-b px-2 py-1">
                    <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs text-primary"
                        disabled={allSelected || !options.length}
                        onClick={() =>
                            onChange(options.map((option) => option.value))
                        }
                    >
                        Select All
                    </Button>

                    <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs"
                        disabled={!value.length}
                        onClick={() => onChange([])}
                    >
                        Unselect All
                    </Button>
                </div>

                <div className="max-h-64 overflow-y-auto p-1">
                    {visibleOptions.map((option) => (
                        <label
                            key={option.value}
                            className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-2 hover:bg-muted"
                        >
                            <Checkbox
                                checked={selected.has(option.value)}
                                onCheckedChange={() =>
                                    toggleValue(option.value)
                                }
                            />

                            <span
                                title={option.label}
                                className="min-w-0 truncate text-xs"
                            >
                                {option.label}
                            </span>
                        </label>
                    ))}

                    {!visibleOptions.length && (
                        <p className="p-4 text-center text-xs text-muted-foreground">
                            No options found.
                        </p>
                    )}
                </div>
            </PopoverContent>
        </Popover>
    );
}