import type { SoftwareAction, SoftwareInventoryCategory, SoftwareInventoryEntry } from '../types/softwareInventory.types';

export const PREVIEW_ACTIONS = new Set<SoftwareAction>(['upgrade', 'reinstall', 'remove', 'purge']);
export const CONFIRM_TARGET_ACTIONS = new Set<SoftwareAction>(['remove', 'purge', 'stop', 'restart', 'disable', 'mask', 'rename', 'delete', 'clean-cache']);
export const READ_ACTIONS = new Set<SoftwareAction>(['details', 'logs']);

export function actionTarget(category: SoftwareInventoryCategory, item: SoftwareInventoryEntry | null) {
  if (!item) return '@apt';
  if (category === 'local') return item.path ?? '';
  if (category === 'manual' || category === 'installed') {
    // APT treats a bare final +/- specially; prefer an architecture-qualified
    // name for those packages and keep dpkg's exact multiarch identifier.
    if (!item.name.includes(':') && /[+-]$/.test(item.name) && item.architecture)
      return item.name + ':' + item.architecture;
  }
  return item.name;
}

export function serviceMatches(item: SoftwareInventoryEntry, filter: string) {
  if (filter === 'all') return true;
  if (filter === 'enabled') return item.state === 'enabled' || item.state === 'enabled-runtime';
  if (filter === 'disabled') return item.state === 'disabled';
  if (filter === 'masked') return item.state === 'masked' || item.state === 'masked-runtime';
  return item.activeState === filter;
}

export function availableActions(category: SoftwareInventoryCategory, item: SoftwareInventoryEntry): {
  primary: SoftwareAction[]; more: SoftwareAction[];
} {
  if (category === 'manual' || category === 'installed') {
    const target = actionTarget(category, item);
    if (!/^[a-z0-9][a-z0-9+.-]*(?::[a-z0-9][a-z0-9-]*)?$/.test(target) || /[+-]$/.test(target))
      return {primary: [], more: []};
    return {primary: ['upgrade'], more: ['details', 'reinstall', ...(category === 'manual' ? [] : ['mark-manual' as const]),
      'mark-auto', 'hold', 'unhold', 'remove', 'purge']};
  }
  if (category === 'local') {
    if (!item.path || /[\u0000-\u001f\u007f-\u009f]/.test(item.path)) return {primary: [], more: []};
    return {primary: ['details'], more: ['rename', ...(['file', 'directory', 'symlink'].includes(item.kind) ? ['delete' as const] : [])]};
  }
  const masked = item.state === 'masked' || item.state === 'masked-runtime';
  const enabled = item.state === 'enabled' || item.state === 'enabled-runtime';
  const template = item.name.endsWith('@.service');
  const running = item.activeState === 'active' || item.activeState === 'activating' || item.activeState === 'reloading';
  const primary: SoftwareAction[] = [];
  const more: SoftwareAction[] = ['details', 'logs'];
  if (!template && !masked) {
    primary.push(running ? 'stop' : 'start');
    more.push(running ? 'start' : 'stop', 'restart', 'reload', 'reset-failed');
  }
  if (masked) { primary.push('unmask'); if (!template) more.push('stop', 'reset-failed'); }
  else if (enabled) primary.push('disable');
  else if (item.state === 'disabled' || item.state === 'indirect') primary.push('enable');
  if (!masked) more.push('mask');
  return {primary, more};
}
