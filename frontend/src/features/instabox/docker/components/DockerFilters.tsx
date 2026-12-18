import { Search, X, RotateCcw } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import type {
  DockerFiltersState,
  DockerMachineOption,
  DockerResourceType,
  DockerStateFilter,
} from '../types/docker.types';

interface Props {
  activeTab: DockerResourceType;
  filters: DockerFiltersState;
  machines: DockerMachineOption[];
  hideMachineFilter?: boolean;
  hasActiveFilters: boolean;

  onChange: <K extends keyof DockerFiltersState>(
    key: K,
    value: DockerFiltersState[K]
  ) => void;

  onReset: () => void;
}

export default function DockerFilters({
  activeTab,
  filters,
  machines,
  hideMachineFilter = false,
  hasActiveFilters,
  onChange,
  onReset,
}: Readonly<Props>) {
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2">
      <div className="relative min-w-48 flex-1">
        <Search
          className="text-muted-foreground absolute top-1/2 left-3 size-4
            -translate-y-1/2"
        />

        <Input
          aria-label={`Search ${activeTab}`}
          placeholder={`Search ${activeTab}...`}
          value={filters.searchQuery}
          onChange={(event) => onChange('searchQuery', event.target.value)}
          className="h-9 pr-9 pl-9 text-xs"
        />

        {filters.searchQuery && (
          <button
            type="button"
            aria-label="Clear search"
            className="text-muted-foreground hover:text-foreground absolute
              top-1/2 right-3 -translate-y-1/2"
            onClick={() => onChange('searchQuery', '')}
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {!hideMachineFilter && (
        <Select
          value={filters.selectedMachine}
          onValueChange={(value) => onChange('selectedMachine', value)}
        >
          <SelectTrigger
            aria-label="Filter by machine"
            className="h-9 w-56 text-xs"
          >
            <SelectValue placeholder="All Machines" />
          </SelectTrigger>

          <SelectContent>
            <SelectItem value="ALL">All Machines</SelectItem>

            {machines.map((machine) => (
              <SelectItem key={machine.value} value={machine.value}>
                {machine.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {activeTab === 'containers' && (
        <Select
          value={filters.stateFilter}
          onValueChange={(value) =>
            onChange('stateFilter', value as DockerStateFilter)
          }
        >
          <SelectTrigger
            aria-label="Filter by container state"
            className="h-9 w-40 text-xs"
          >
            <SelectValue placeholder="All States" />
          </SelectTrigger>

          <SelectContent>
            <SelectItem value="ALL">All States</SelectItem>

            <SelectItem value="running">Running</SelectItem>

            <SelectItem value="stopped">Stopped / Exited</SelectItem>

            <SelectItem value="paused">Paused</SelectItem>

            <SelectItem value="restarting">Restarting</SelectItem>
          </SelectContent>
        </Select>
      )}

      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          className="text-destructive hover:text-destructive h-9 text-xs"
          onClick={onReset}
        >
          <RotateCcw className="size-3.5" />
          Reset Filters
        </Button>
      )}
    </div>
  );
}
