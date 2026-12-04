import { Search, X, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import PortMultiSelect from "./PortMultiSelect";

import type {
    PortFiltersState,
    PortFilterOptions,
    PortSearchField,
} from "../types/port.types";

interface Props {
    filters: PortFiltersState;
    options: PortFilterOptions;
    showAdvanced: boolean;
    hasActiveFilters: boolean;
    hideMachineFilter?: boolean;

    onChange: <K extends keyof PortFiltersState>(
        key: K,
        value: PortFiltersState[K]
    ) => void;

    onReset: () => void;
}

const SEARCH_FIELDS: {
    value: PortSearchField;
    label: string;
}[] = [
    { value: "ALL", label: "All Fields" },
    { value: "portName", label: "Port Name" },
    { value: "portNumber", label: "Port Number" },
    { value: "portId", label: "Port ID" },
    { value: "machine", label: "VM Name / ID" },
    { value: "url", label: "URL" },
];

export default function PortFilters({
    filters,
    options,
    showAdvanced,
    hasActiveFilters,
    hideMachineFilter = false,
    onChange,
    onReset,
}: Readonly<Props>) {
    return (
        <div className="shrink-0 space-y-2">
            {/* Primary filters */}
            <div className="flex flex-wrap items-center gap-2">

                <Select
                    value={filters.searchField}
                    onValueChange={(value) =>
                        onChange(
                            "searchField",
                            value as PortSearchField
                        )
                    }
                >
                    <SelectTrigger className="h-9 w-36 text-xs">
                        <SelectValue placeholder="Search in" />
                    </SelectTrigger>

                    <SelectContent>
                        {SEARCH_FIELDS.map((field) => (
                            <SelectItem
                                key={field.value}
                                value={field.value}
                            >
                                {field.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                <div className="relative min-w-48 flex-1">
                    <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                        aria-label="Search ports"
                        value={filters.searchQuery}
                        onChange={(event) =>
                            onChange("searchQuery", event.target.value)
                        }
                        placeholder="Search ports, machines, IDs..."
                        className="h-9 pl-9 pr-9 text-xs"
                    />

                    {filters.searchQuery && (
                        <button
                            type="button"
                            aria-label="Clear search"
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            onClick={() => onChange("searchQuery", "")}
                        >
                            <X className="size-3.5" />
                        </button>
                    )}
                </div>

                {!hideMachineFilter && (
                    <PortMultiSelect
                        label="Machines"
                        options={options.machines}
                        value={filters.machines}
                        onChange={(value) =>
                            onChange("machines", value)
                        }
                        className="w-44"
                    />
                )}

                <PortMultiSelect
                    label="Protocol"
                    options={options.protocols}
                    value={filters.protocols}
                    onChange={(value) =>
                        onChange("protocols", value)
                    }
                    className="w-36"
                />

                <PortMultiSelect
                    label="Access"
                    options={options.accesses}
                    value={filters.accesses}
                    onChange={(value) =>
                        onChange("accesses", value)
                    }
                    className="w-36"
                />

                {hasActiveFilters && (
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-9 text-xs text-destructive hover:text-destructive"
                        onClick={onReset}
                    >
                        <RotateCcw className="size-3.5" />
                        Reset
                    </Button>
                )}
            </div>

            {/* Advanced filters */}
            {showAdvanced && (
                <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-muted/30 p-2">

                    <PortMultiSelect
                        label="Include Ports"
                        placeholder="Any"
                        options={options.portNumbers}
                        value={filters.includePorts}
                        onChange={(value) =>
                            onChange("includePorts", value)
                        }
                        className="w-44"
                    />

                    <PortMultiSelect
                        label="Exclude Ports"
                        placeholder="None"
                        options={options.portNumbers}
                        value={filters.excludePorts}
                        onChange={(value) =>
                            onChange("excludePorts", value)
                        }
                        className="w-44"
                    />

                    <div className="flex min-w-48 flex-1 items-center gap-2">
                        <span className="shrink-0 text-xs text-muted-foreground">
                            URL Contains
                        </span>

                        <Input
                            aria-label="Filter by URL"
                            value={filters.urlKeyword}
                            onChange={(event) =>
                                onChange("urlKeyword", event.target.value)
                            }
                            placeholder="instabox.tech"
                            className="h-9 text-xs"
                        />
                    </div>
                </div>
            )}
        </div>
    );
}