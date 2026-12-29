import type { SoftwareInventoryEntry } from '../types/softwareInventory.types';

export const SOFTWARE_PAGE_SIZE = 50;

export function filterSoftwareEntries(items: readonly SoftwareInventoryEntry[], search: string, group: string) {
  const needle = search.trim().toLowerCase();
  return items.filter(item => {
    if (group && item.group !== group) return false;
    if (!needle) return true;
    return [item.name, item.group, item.version, item.architecture, item.path,
      item.kind, item.owner, item.permissions, item.state, item.preset, item.activeState]
      .some(value => value?.toLowerCase().includes(needle));
  }).sort((a, b) => a.group.localeCompare(b.group) || a.name.localeCompare(b.name));
}

export function softwarePage(items: readonly SoftwareInventoryEntry[], requested: number) {
  const total = Math.max(1, Math.ceil(items.length / SOFTWARE_PAGE_SIZE));
  const page = Math.min(Math.max(1, requested), total);
  return { page, total, rows: items.slice((page - 1) * SOFTWARE_PAGE_SIZE, page * SOFTWARE_PAGE_SIZE) };
}

export function inventorySize(size: number | null) {
  if (size === null || !Number.isFinite(size) || size < 0) return '—';
  if (size < 1024) return size + ' B';
  if (size < 1024 ** 2) return (size / 1024).toFixed(1) + ' KiB';
  if (size < 1024 ** 3) return (size / 1024 ** 2).toFixed(1) + ' MiB';
  return (size / 1024 ** 3).toFixed(1) + ' GiB';
}
