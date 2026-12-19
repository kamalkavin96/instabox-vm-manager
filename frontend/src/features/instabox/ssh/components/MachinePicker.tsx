import { useMemo } from 'react';
import { Check, Plus, Server, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import MachineFilters from '../../machines/components/filters/MachineFilters';
import MachineActiveFilters from '../../machines/components/filters/MachineActiveFilters';
import { useMachineFilters } from '../../machines/hooks/useMachineFilters';
import { isMachineRunning } from '../../machines/utils/machine.utils';
import type { Machine } from '../../machines/types/machine.types';
import type { Organization } from '../../organizations/types/organization.types';

interface Props {
  machines: Machine[];
  organizations: Organization[];
  openIds: string[];
  pickedIds: string[];
  onPicked: (ids: string[]) => void;
  onOpen: (ids: string[]) => void;
  onDismiss: () => void;
}

export default function MachinePicker(p: Readonly<Props>) {
  const f = useMachineFilters(p.machines);
  const names = useMemo(() => new Map(p.organizations.map((o) => [o.organizationId, o.organizationName])), [p.organizations]);
  const definitions = useMemo(() => f.definitions.map((d) => d.key === 'organizationId'
    ? { ...d, options: d.options.map((o) => ({ ...o, label: names.get(o.value) || o.label })) }
    : d), [f.definitions, names]);
  const open = new Set(p.openIds);
  const picked = new Set(p.pickedIds);
  const eligible = (m: Machine) => isMachineRunning(m.state) && m.runtimeReady !== false && !open.has(m.machineId);
  const visible = f.filteredMachines.filter(eligible).map((m) => m.machineId);
  const all = p.machines.filter(eligible).map((m) => m.machineId);
  const current = p.machines.filter((m) => picked.has(m.machineId) && eligible(m)).map((m) => m.machineId);

  return (
    <aside className="min-w-0 rounded-lg border bg-card" aria-label="Machine inventory">
      <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
        <div className="flex items-center gap-2 text-sm font-semibold"><Server className="size-4 text-muted-foreground" /> Add machines</div>
        <Button variant="ghost" size="icon-sm" onClick={p.onDismiss} aria-label="Hide machine picker" title="Hide picker"><X className="size-4" /></Button>
      </div>
      <div className="space-y-3 p-3">
        <MachineFilters search={f.search} onSearchChange={f.setSearch} filters={f.filters}
          definitions={definitions} onToggleFilter={f.toggleFilter} onClearFilter={f.clearFilter} onClearAll={f.clearAllFilters} />
        <MachineActiveFilters filters={f.activeFilters.map((a) => a.key === 'organizationId' ? { ...a, label: names.get(a.value) || a.label } : a)} onRemove={f.removeFilter} />
        <div className="flex flex-wrap items-center gap-1.5">
          <Button size="sm" variant="outline" disabled={!visible.length} onClick={() => p.onPicked([...new Set([...p.pickedIds, ...visible])])}>Select filtered</Button>
          <Button size="sm" variant="ghost" disabled={!p.pickedIds.length} onClick={() => p.onPicked([])}>Clear selection</Button>
        </div>
        <p className="text-xs text-muted-foreground">{f.filteredMachines.length} listed · {current.length} selected to open</p>
        <ul className="max-h-[480px] overflow-y-auto divide-y rounded-md border">
          {f.filteredMachines.map((m) => {
            const id = m.machineId;
            const name = m.name || id;
            const active = open.has(id);
            const canOpen = eligible(m);
            return (
              <li key={id}>
                <label className={cn('flex items-center gap-2 p-2.5 text-xs', canOpen ? 'cursor-pointer hover:bg-muted/40' : 'opacity-70')}>
                  <input type="checkbox" className="size-4 shrink-0 accent-current"
                    checked={active || picked.has(id)} disabled={!canOpen}
                    aria-label={`Select ${name}`}
                    onChange={(e) => p.onPicked(e.target.checked ? [...new Set([...p.pickedIds, id])] : p.pickedIds.filter((x) => x !== id))} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium" title={id}>{name}</span>
                    <span className="block truncate text-muted-foreground">{names.get(m.organizationId ?? '') || m.organizationId || 'Unknown organization'}</span>
                  </span>
                  <span className={cn('shrink-0 rounded px-1.5 py-0.5', active ? 'bg-primary/10 text-primary' : canOpen ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground')}>
                    {active ? <span className="flex items-center gap-1"><Check className="size-3" /> Open</span> : m.runtimeReady === false ? 'Not ready' : m.state || 'Unknown'}
                  </span>
                </label>
              </li>
            );
          })}
          {!f.filteredMachines.length && <li className="p-5 text-center text-xs text-muted-foreground">No matching machines.</li>}
        </ul>
        <div className="grid grid-cols-2 gap-2">
          <Button className="col-span-2" size="sm" disabled={!current.length} onClick={() => p.onOpen(current)}><Plus className="size-4" /> Open selected ({current.length})</Button>
          <Button size="sm" variant="outline" disabled={!visible.length} onClick={() => p.onOpen(visible)}>Open filtered ({visible.length})</Button>
          <Button size="sm" variant="outline" disabled={!all.length} onClick={() => p.onOpen(all)}>Open all ready ({all.length})</Button>
        </div>
        <p className="text-[11px] text-muted-foreground">Only running, ready or readiness-unknown machines can be opened. No automatic start or resume.</p>
      </div>
    </aside>
  );
}
