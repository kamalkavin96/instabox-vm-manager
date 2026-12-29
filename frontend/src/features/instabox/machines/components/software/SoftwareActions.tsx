import { useRef, useState } from 'react';
import {
  MoreHorizontal, Info, ScrollText, ArrowUpCircle, RotateCw, Trash2, Eraser, Pin,
  PinOff, Lock, Unlock, Play, Square, Power, PowerOff, RefreshCw, Ban, PenLine,
  Loader2, AlertTriangle, Package, Download, type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { useExecuteSoftwareActionMutation } from '../../services/softwareInventoryApi';
import type { SoftwareAction, SoftwareInventoryCategory, SoftwareInventoryEntry, SoftwareActionResult } from '../../types/softwareInventory.types';
import { actionTarget, availableActions, PREVIEW_ACTIONS, CONFIRM_TARGET_ACTIONS, READ_ACTIONS } from '../../utils/softwareActions.utils';

const ACTIONS: Record<SoftwareAction, { label: string; Icon: LucideIcon; color: string; description: string }> = {
  details: {label:'Details',Icon:Info,color:'text-sky-600 dark:text-sky-400',description:'Read the current metadata for this item.'},
  logs: {label:'Recent logs',Icon:ScrollText,color:'text-sky-600 dark:text-sky-400',description:'Read up to the last 100 journal entries for this service.'},
  upgrade: {label:'Update',Icon:ArrowUpCircle,color:'text-blue-600 dark:text-blue-400',description:'Upgrade this package using the current APT indexes. Dependencies may change; review the simulation first.'},
  reinstall: {label:'Reinstall',Icon:RotateCw,color:'text-blue-600 dark:text-blue-400',description:'Reinstall the package. Review the simulated changes first.'},
  remove: {label:'Uninstall',Icon:Trash2,color:'text-red-600 dark:text-red-400',description:'Remove the package. APT may also remove dependent packages; review the full plan.'},
  purge: {label:'Purge configuration',Icon:Eraser,color:'text-red-600 dark:text-red-400',description:'Remove the package and its package-managed configuration. Dependencies may also be removed.'},
  'mark-manual': {label:'Mark manual',Icon:Pin,color:'text-emerald-600 dark:text-emerald-400',description:'Mark this package as manually selected.'},
  'mark-auto': {label:'Mark automatic',Icon:PinOff,color:'text-amber-600 dark:text-amber-400',description:'Mark as automatically installed. It may become eligible for future autoremove.'},
  hold: {label:'Hold version',Icon:Lock,color:'text-violet-600 dark:text-violet-400',description:'Prevent automatic package upgrades until the hold is removed.'},
  unhold: {label:'Remove hold',Icon:Unlock,color:'text-violet-600 dark:text-violet-400',description:'Allow APT to upgrade this package again.'},
  'refresh-index': {label:'Refresh APT indexes',Icon:Download,color:'text-blue-600 dark:text-blue-400',description:'Refresh repository metadata for the entire VM; installed packages are not upgraded.'},
  'clean-cache': {label:'Clean APT cache',Icon:Eraser,color:'text-amber-600 dark:text-amber-400',description:'Clear downloaded APT package archives for the entire VM. Installed packages are not removed.'},
  start: {label:'Start',Icon:Play,color:'text-emerald-600 dark:text-emerald-400',description:'Start this service now. This does not enable it at boot.'},
  stop: {label:'Stop',Icon:Square,color:'text-red-600 dark:text-red-400',description:'Stop this service now. Network, SSH or application availability may be interrupted.'},
  restart: {label:'Restart',Icon:RotateCw,color:'text-amber-600 dark:text-amber-400',description:'Restart the service; active connections may be interrupted.'},
  reload: {label:'Reload',Icon:RefreshCw,color:'text-blue-600 dark:text-blue-400',description:'Ask the service to reload its configuration if supported.'},
  enable: {label:'Enable',Icon:Power,color:'text-emerald-600 dark:text-emerald-400',description:'Configure this service to start at boot. Does not start it now.'},
  disable: {label:'Disable',Icon:PowerOff,color:'text-amber-600 dark:text-amber-400',description:'Disable automatic startup. Does not stop the current service.'},
  mask: {label:'Mask',Icon:Ban,color:'text-red-600 dark:text-red-400',description:'Prevent this unit from being started. This can break dependencies.'},
  unmask: {label:'Unmask',Icon:Unlock,color:'text-emerald-600 dark:text-emerald-400',description:'Remove the systemd mask so the service can be started again.'},
  'reset-failed': {label:'Reset failed state',Icon:RefreshCw,color:'text-sky-600 dark:text-sky-400',description:'Clear the service failure state and start-rate counters.'},
  rename: {label:'Rename',Icon:PenLine,color:'text-amber-600 dark:text-amber-400',description:'Rename this direct directory entry without overwriting an existing file. Programs using the old path may stop working.'},
  delete: {label:'Delete',Icon:Trash2,color:'text-red-600 dark:text-red-400',description:'Permanently unlink this file or symlink, or remove an empty directory. Non-empty directories are not removed.'},
};

export interface SelectedSoftwareAction { item: SoftwareInventoryEntry | null; action: SoftwareAction }

function ActionMenu({ actions, onSelect, disabled, label = 'More' }: {
  actions: SoftwareAction[]; onSelect: (a: SoftwareAction) => void; disabled: boolean; label?: string;
}) {
  return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button size="sm" variant="outline" type="button" disabled={disabled}><MoreHorizontal className="size-4"/>{label}</Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="min-w-48">
      {actions.map(action => { const { Icon, color, label } = ACTIONS[action]; return <DropdownMenuItem key={action} onSelect={() => onSelect(action)}>
        <Icon className={'size-4 ' + color}/>{label}
      </DropdownMenuItem>; })}
    </DropdownMenuContent>
  </DropdownMenu>;
}

export function SoftwareRowActions({ category, item, disabled, select }: {
  category: SoftwareInventoryCategory; item: SoftwareInventoryEntry; disabled: boolean;
  select: (value: SelectedSoftwareAction) => void;
}) {
  const { primary, more } = availableActions(category, item);
  if (!primary.length && !more.length) return <span className="text-muted-foreground">Unsupported identifier</span>;
  return <div className="flex flex-wrap justify-end gap-1">
    {primary.map(action => { const {Icon, color, label} = ACTIONS[action]; return <Button key={action} variant="outline" size="sm" type="button"
      disabled={disabled} onClick={() => select({item, action})}><Icon className={'size-3.5 ' + color}/>{label}</Button>; })}
    {more.length > 0 && <ActionMenu actions={more} disabled={disabled} onSelect={action => select({item, action})}/>}
  </div>;
}

export function AptManagementMenu({disabled, select}: {disabled: boolean; select: (value: SelectedSoftwareAction) => void}) {
  return <ActionMenu label="APT tools" actions={['refresh-index','clean-cache']} disabled={disabled}
    onSelect={action => select({item: null, action})}/>;
}

function errorMessage(error: unknown) {
  if (error && typeof error === 'object' && 'data' in error && error.data &&
      typeof error.data === 'object' && 'message' in error.data && typeof error.data.message === 'string') return error.data.message;
  return 'Request failed. Refresh the inventory before retrying a change.';
}

export function SoftwareActionDialog({ machineId, category, selected, close }: {
  machineId: string; category: SoftwareInventoryCategory; selected: SelectedSoftwareAction; close: () => void;
}) {
  const { action, item } = selected;
  const config = ACTIONS[action];
  const target = actionTarget(category, item);
  const previewRequired = PREVIEW_ACTIONS.has(action);
  const needsText = CONFIRM_TARGET_ACTIONS.has(action);
  const read = READ_ACTIONS.has(action);
  const [execute, mutation] = useExecuteSoftwareActionMutation();
  const [plan, setPlan] = useState<SoftwareActionResult | null>(null);
  const [result, setResult] = useState<SoftwareActionResult | null>(null);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [newName, setNewName] = useState(item?.name ?? '');
  const lock = useRef(false);
  // An actual execution (even a timeout) must not be automatically repeated.
  const [attempted, setAttempted] = useState(false);

  async function submit(preview: boolean) {
    if (lock.current || (!preview && attempted)) return;
    lock.current = true;
    setError('');
    if (preview) setPlan(null);
    else setAttempted(true);
    try {
      const response = await execute({ machineId, category, request: {
        action, target, newName: action === 'rename' ? newName : undefined,
        preview, confirmed: !preview && !read,
        confirmation, planToken: !preview ? plan?.planToken ?? undefined : undefined,
      }}).unwrap();
      if (preview) setPlan(response);
      else setResult(response);
    } catch (err) { setError(errorMessage(err)); }
    finally { lock.current = false; }
  }

  const busy = mutation.isLoading;
  const validRename = action !== 'rename' || (newName.trim() !== '' && newName !== item?.name && newName !== '.' && newName !== '..' && !newName.includes('/') && !/[\u0000-\u001f\u007f-\u009f]/.test(newName));
  const ready = !busy && !attempted && validRename && (!needsText || confirmation === target) && (!previewRequired || !!plan?.planToken);
  const output = result ?? plan;
  return <Dialog open onOpenChange={open => { if (!open && !lock.current) close(); }}>
    <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2"><config.Icon className={'size-5 ' + config.color}/>{config.label}</DialogTitle>
        <DialogDescription>{config.description}</DialogDescription>
      </DialogHeader>
      <div className="space-y-3 min-w-0">
        <div className="rounded-md border p-2 text-xs space-y-1">
          <div><span className="text-muted-foreground">VM: </span><span className="break-all">{machineId}</span></div>
          <div><span className="text-muted-foreground">Target: </span><span className="break-all font-mono">{item ? target : 'Entire VM APT cache / indexes'}</span></div>
        </div>
        {!read && <div className="flex items-start gap-2 rounded-md border border-amber-500/30 p-2 text-xs text-amber-700 dark:text-amber-300">
          <AlertTriangle className="size-4 shrink-0"/> This is a live VM operation. Verify the target. Package and service actions require root or non-interactive sudo.
        </div>}
        {action === 'rename' && <label className="block text-xs">New name<Input value={newName} disabled={busy || attempted} maxLength={255} onChange={event => setNewName(event.target.value)} className="mt-1"/></label>}
        {previewRequired && !attempted && <div className="space-y-1">
          <Button size="sm" variant="outline" disabled={busy} onClick={() => void submit(true)}><Package className="size-4"/> {plan ? 'Preview again' : 'Preview APT changes'}</Button>
          <p className="text-xs text-muted-foreground">No packages are changed by preview. The backend rechecks the plan before applying.</p>
        </div>}
        {needsText && !attempted && <label className="block text-xs">Type <span className="font-mono break-all">{target}</span> to confirm
          <Input aria-label="Type exact target" value={confirmation} disabled={busy} onChange={event => setConfirmation(event.target.value)} className="mt-1"/>
        </label>}
        {busy && <div role="status" className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="size-4 animate-spin"/> Working on VM…</div>}
        {error && <div role="alert" className="rounded border border-red-500/30 p-2 text-xs text-red-600 dark:text-red-400">{error}</div>}
        {output && <div className="space-y-1">
          <p role="status" className={'text-sm font-medium ' + (output.success ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400')}>{output.message}</p>
          {output.truncated && <p className="text-xs text-amber-600 dark:text-amber-400">Output is truncated.</p>}
          {output.output && <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted p-3 text-xs">{output.output}</pre>}
        </div>}
      </div>
      <DialogFooter>
        <Button variant="outline" disabled={busy} onClick={close}>{attempted ? 'Close' : 'Cancel'}</Button>
        {!attempted && <Button disabled={!ready} variant={needsText ? 'destructive' : 'default'} onClick={() => void submit(false)}>
          <config.Icon className="size-4"/>{read ? 'View' : 'Confirm ' + config.label.toLowerCase()}
        </Button>}
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
