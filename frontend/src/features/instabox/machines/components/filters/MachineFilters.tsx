import {
    SlidersHorizontal,
    Search,
    X,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";

import MachineFilterDropdown from
    "./MachineFilterDropdown";

import type {
    MachineFilterKey,
    MachineFilterDefinition,
    MachineFilters as FilterValues,
} from "../../types/machineFilter.types";


interface Props {

    search: string;

    onSearchChange: (value: string) => void;

    filters: FilterValues;

    definitions: MachineFilterDefinition[];

    onToggleFilter: (
        key: MachineFilterKey,
        value: string
    ) => void;

    onClearFilter: (
        key: MachineFilterKey
    ) => void;

    onClearAll: () => void;
}


const PRIMARY_FILTERS: MachineFilterKey[] = [
    "state",
    "plan",
    "organizationId",
];


export default function MachineFilters({
    search,
    onSearchChange,
    filters,
    definitions,
    onToggleFilter,
    onClearFilter,
    onClearAll,
}: Readonly<Props>) {

    const primaryFilters = definitions.filter(
        (definition) =>
            PRIMARY_FILTERS.includes(definition.key)
    );

    const advancedFilters = definitions.filter(
        (definition) =>
            !PRIMARY_FILTERS.includes(definition.key)
    );

    const advancedCount = advancedFilters.reduce(
        (total, definition) =>
            total + filters[definition.key].length,
        0
    );

    const hasFilters = Object.values(filters).some(
        (values) => values.length > 0
    );


    const renderFilter = (
        definition: MachineFilterDefinition
    ) => (

        <MachineFilterDropdown

            key={definition.key}

            label={definition.label}

            options={definition.options}

            selected={filters[definition.key]}

            onToggle={(value) =>
                onToggleFilter(
                    definition.key,
                    value
                )
            }

            onClear={() =>
                onClearFilter(definition.key)
            }

        />

    );


    return (

        <div className="
            flex flex-wrap items-center gap-2
        ">

            {/* Search */}

            <div className="
                relative w-full sm:w-64
            ">

                <Search className="
                    absolute left-3 top-1/2
                    size-4 -translate-y-1/2
                    text-primary
                " />

                <input
                    type="text"
                    aria-label="Search machines"
                    placeholder="Search machines..."
                    value={search}
                    onChange={(event) =>
                        onSearchChange(event.target.value)
                    }
                    className="
                        h-9 w-full rounded-md
                        border border-input
                        bg-background pl-9 pr-9
                        text-sm outline-none
                        focus:ring-2 focus:ring-primary/20
                    "
                />

                {search && (

                    <button
                        type="button"
                        aria-label="Clear search"
                        onClick={() => onSearchChange("")}
                        className="
                            absolute right-3 top-1/2
                            -translate-y-1/2
                            text-muted-foreground
                            hover:text-foreground
                        "
                    >

                        <X className="size-4" />

                    </button>

                )}

            </div>


            {/* Primary Filters */}

            {primaryFilters.map(renderFilter)}


            {/* Advanced Filters */}

            <Popover>

                <PopoverTrigger asChild>

                    <Button
                        variant="outline"
                        size="sm"
                        className="h-9 gap-2"
                    >

                        <SlidersHorizontal className="size-4" />

                        More Filters

                        {advancedCount > 0 && (

                            <span className="
                                rounded-sm bg-primary/10
                                px-1.5 py-0.5
                                text-xs text-primary
                            ">

                                {advancedCount}

                            </span>

                        )}

                    </Button>

                </PopoverTrigger>


                <PopoverContent
                    align="start"
                    className="w-80 p-0"
                >

                    <div className="
                        border-b border-border p-3
                    ">

                        <h3 className="text-sm font-semibold">

                            Advanced Filters

                        </h3>

                        <p className="
                            mt-1 text-xs text-muted-foreground
                        ">

                            Combine multiple machine properties.

                        </p>

                    </div>

                    <div className="
                        grid max-h-96 grid-cols-2
                        gap-2 overflow-y-auto p-3
                    ">

                        {advancedFilters.map(renderFilter)}

                    </div>

                </PopoverContent>

            </Popover>


            {/* Clear Filters */}

            {(hasFilters || search) && (

                <Button
                    variant="ghost"
                    size="sm"
                    onClick={onClearAll}
                    className="text-muted-foreground"
                >

                    <X className="size-3.5" />

                    Clear All

                </Button>

            )}

        </div>

    );
}