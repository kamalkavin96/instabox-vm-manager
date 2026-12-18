import { SlidersHorizontal, Search, X } from 'lucide-react';

import { Button } from '@/components/ui/button';

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

import MachineFilterDropdown from './MachineFilterDropdown';

import type {
  MachineFilterKey,
  MachineFilterDefinition,
  MachineFilters as FilterValues,
} from '../../types/machineFilter.types';

interface Props {
  search: string;

  onSearchChange: (value: string) => void;

  filters: FilterValues;

  definitions: MachineFilterDefinition[];

  onToggleFilter: (key: MachineFilterKey, value: string) => void;

  onClearFilter: (key: MachineFilterKey) => void;

  onClearAll: () => void;
}

const PRIMARY_FILTERS: MachineFilterKey[] = ['state', 'plan', 'organizationId'];

export default function MachineFilters({
  search,
  onSearchChange,
  filters,
  definitions,
  onToggleFilter,
  onClearFilter,
  onClearAll,
}: Readonly<Props>) {
  const primaryFilters = definitions.filter((definition) =>
    PRIMARY_FILTERS.includes(definition.key)
  );

  const advancedFilters = definitions.filter(
    (definition) => !PRIMARY_FILTERS.includes(definition.key)
  );

  const advancedCount = advancedFilters.reduce(
    (total, definition) => total + filters[definition.key].length,
    0
  );

  const hasFilters = Object.values(filters).some((values) => values.length > 0);

  const renderFilter = (definition: MachineFilterDefinition) => (
    <MachineFilterDropdown
      key={definition.key}

      label={definition.label}

      options={definition.options}

      selected={filters[definition.key]}

      onToggle={(value) => onToggleFilter(definition.key, value)}

      onClear={() => onClearFilter(definition.key)}
    />
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Search */}

      <div className="relative w-full sm:w-64">
        <Search
          className="text-primary absolute top-1/2 left-3 size-4
            -translate-y-1/2"
        />

        <input
          type="text"
          aria-label="Search machines"
          placeholder="Search machines..."
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          className="border-input bg-background focus:ring-primary/20 h-9 w-full
            rounded-md border pr-9 pl-9 text-sm outline-none focus:ring-2"
        />

        {search && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => onSearchChange('')}
            className="text-muted-foreground hover:text-foreground absolute
              top-1/2 right-3 -translate-y-1/2"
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
          <Button variant="outline" size="sm" className="h-9 gap-2">
            <SlidersHorizontal className="size-4" />
            More Filters
            {advancedCount > 0 && (
              <span
                className="bg-primary/10 text-primary rounded-sm px-1.5 py-0.5
                  text-xs"
              >
                {advancedCount}
              </span>
            )}
          </Button>
        </PopoverTrigger>

        <PopoverContent align="start" className="w-80 p-0">
          <div className="border-border border-b p-3">
            <h3 className="text-sm font-semibold">Advanced Filters</h3>

            <p className="text-muted-foreground mt-1 text-xs">
              Combine multiple machine properties.
            </p>
          </div>

          <div className="grid max-h-96 grid-cols-2 gap-2 overflow-y-auto p-3">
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
