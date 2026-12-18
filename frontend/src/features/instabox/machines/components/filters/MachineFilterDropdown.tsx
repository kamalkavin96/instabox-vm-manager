import { useState } from 'react';

import { ChevronDown, Check, Search } from 'lucide-react';

import { Button } from '@/components/ui/button';

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

import { cn } from '@/lib/utils';

import type { MachineFilterOption } from '../../types/machineFilter.types';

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
  const [search, setSearch] = useState('');

  const [open, setOpen] = useState(false);

  const filteredOptions = options.filter((option) =>
    option.label.toLowerCase().includes(search.trim().toLowerCase())
  );

  const active = selected.length > 0;

  return (
    <Popover
      open={open}
      onOpenChange={(value) => {
        setOpen(value);

        if (!value) {
          setSearch('');
        }
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            'h-9 gap-2 font-normal',

            active && 'border-primary/40 bg-primary/5 text-primary'
          )}
        >
          {label}

          {active && (
            <span
              className="bg-primary/10 text-primary flex min-w-5 items-center
                justify-center rounded-sm px-1 text-xs font-semibold"
            >
              {selected.length}
            </span>
          )}

          <ChevronDown className="size-3.5 opacity-60" />
        </Button>
      </PopoverTrigger>

      <PopoverContent align="start" className="w-64 p-0">
        {/* Header */}

        <div
          className="border-border flex items-center justify-between border-b
            px-3 py-2"
        >
          <span className="text-sm font-semibold">{label}</span>

          {active && (
            <button
              type="button"
              onClick={onClear}
              className="text-primary text-xs hover:underline"
            >
              Clear
            </button>
          )}
        </div>

        {/* Search */}

        <div className="border-border border-b p-2">
          <div className="relative">
            <Search
              className="text-muted-foreground absolute top-1/2 left-2.5
                size-3.5 -translate-y-1/2"
            />

            <input
              type="text"
              aria-label={`Search ${label}`}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={`Search ${label.toLowerCase()}...`}
              className="border-input bg-background focus:ring-primary h-8
                w-full rounded-md border pr-2 pl-8 text-xs outline-none
                focus:ring-1"
            />
          </div>
        </div>

        {/* Options */}

        <div className="max-h-64 overflow-y-auto p-1">
          {filteredOptions.length === 0 && (
            <p className="text-muted-foreground px-3 py-5 text-center text-xs">
              No options found
            </p>
          )}

          {filteredOptions.map((option) => {
            const checked = selected.includes(option.value);

            return (
              <button
                key={option.value}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => onToggle(option.value)}
                className="hover:bg-muted focus-visible:ring-ring flex w-full
                  items-center gap-2 rounded-sm px-2 py-2 text-left text-sm
                  focus-visible:ring-2 focus-visible:outline-none"
              >
                <span
                  className={cn(
                    'flex size-4 shrink-0',
                    'items-center justify-center',
                    'rounded-sm border',

                    checked
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-input'
                  )}
                >
                  {checked && <Check className="size-3" />}
                </span>

                <span className="min-w-0 flex-1 truncate" title={option.label}>
                  {option.label}
                </span>

                {option.count !== undefined && (
                  <span className="text-muted-foreground text-xs tabular-nums">
                    {option.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Footer */}

        <div
          className="border-border text-muted-foreground border-t px-3 py-2
            text-xs"
        >
          {selected.length} selected
        </div>
      </PopoverContent>
    </Popover>
  );
}
