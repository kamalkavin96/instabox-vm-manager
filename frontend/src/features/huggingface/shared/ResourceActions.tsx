import { useState, type FormEvent } from 'react';
import { MoreHorizontal, ExternalLink, Loader2, Plus, Settings2, Pencil, Trash2, Lock, Unlock, Play, Square, RotateCw, Hammer, Timer, Moon, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AccountFilter } from './InventoryTable';
import type { HuggingFaceAccount } from '../accounts/types/account.types';
import { detailsPath, hubLink, errorMessage, type Resource, type RepoKind, type Receipt, type Action,
  useCreateHfRepositoryMutation, useDeleteHfRepositoryMutation, useRenameHfRepositoryMutation,
  useSetHfVisibilityMutation, useHfLifecycleMutation, useSetHfSleepMutation } from './hubManagementApi';

export function reportReceipt(r: Receipt, message: string) {
  if (r.synced) toast.success(message);
  else toast.warning(message + ' Remote action accepted; local refresh failed. Sync the account before retrying.');
}
const valid = (name: string) => /^[A-Za-z0-9][A-Za-z0-9._-]{0,95}$/.test(name) && !name.includes('..') && !name.includes('--') && !/[.-]$/.test(name) && !name.endsWith('.git');
export function CreateRepositoryDialog({ kind, accounts, accountId, onCreated, disabled }: { kind: RepoKind; accounts: HuggingFaceAccount[]; accountId?: string; onCreated?: (id: string) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState('');
  const [name, setName] = useState('');
  const [visibility, setVisibility] = useState('private');
  const [sdk, setSdk] = useState('static');
  const [create, { isLoading }] = useCreateHfRepositoryMutation();
  const label = kind === 'spaces' ? 'Space' : kind === 'models' ? 'Model' : 'Dataset';
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (isLoading || disabled || !selected || !valid(name.trim())) return;
    try {
      const r = await create({ kind, accountId: selected, name: name.trim(), privateRepository: visibility === 'private', ...(kind === 'spaces' ? { sdk } : {}) }).unwrap();
      reportReceipt(r, label + ' created');
      setOpen(false); onCreated?.(selected);
    } catch (err) { toast.error(errorMessage(err)); }
  };
  return <>
    <Button disabled={!accounts.length || disabled} onClick={() => { setSelected(accounts.some(a => a.accountId === accountId) ? accountId! : accounts[0]?.accountId ?? ''); setName(''); setVisibility('private'); setSdk('static'); setOpen(true); }}><Plus className="size-4" /> Create {label}</Button>
    <Dialog open={open} onOpenChange={v => { if (!isLoading) setOpen(v); }}>
      <DialogContent><DialogHeader><DialogTitle>Create {label}</DialogTitle><DialogDescription>Create a repository in the selected Hugging Face account.</DialogDescription></DialogHeader>
        <form className="space-y-4" onSubmit={submit}>
          <div className="space-y-1"><Label>Account</Label><AccountFilter accounts={accounts} value={selected} onChange={setSelected} all={false} /></div>
          <div className="space-y-1"><Label htmlFor="hf-create-name">Name</Label><Input id="hf-create-name" value={name} onChange={e => setName(e.target.value)} maxLength={96} required /></div>
          <div className="space-y-1"><Label>Visibility</Label><Select value={visibility} onValueChange={setVisibility}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="private">Private</SelectItem><SelectItem value="public">Public</SelectItem></SelectContent></Select></div>
          {kind === 'spaces' && <div className="space-y-1"><Label>SDK</Label><Select value={sdk} onValueChange={setSdk}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="static">Static</SelectItem><SelectItem value="gradio">Gradio</SelectItem><SelectItem value="docker">Docker</SelectItem></SelectContent></Select>
            <p className="text-xs text-muted-foreground">Docker/Gradio availability depends on your plan. Static Spaces have no start/stop controls.</p></div>}
          <DialogFooter><Button type="button" variant="outline" disabled={isLoading} onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={isLoading || disabled || !selected || !valid(name.trim())}>{isLoading && <Loader2 className="size-4 animate-spin" />} Create</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </>;
}
type Operation = Action | 'delete' | 'rename' | 'visibility' | 'sleep';
export type ResourceActionItem = {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
  destructive?: boolean;
};
export const RESOURCE_MENU_CLASS = 'w-64 min-w-0 max-w-[calc(100vw-1.5rem)]';
export const RESOURCE_ITEM_CLASS = 'gap-2 whitespace-nowrap py-2 [&_svg]:size-4 [&_svg]:shrink-0';

export default function ResourceActions({ resource, privateValue, stage, sdk, onChanged, onDeleted, onRenamed, extraActions = [], disabled, mode = 'menu', appUrl }: {
  resource: Resource; privateValue?: boolean | null; stage?: string | null; sdk?: string | null;
  onChanged?: () => void; onDeleted?: () => void; onRenamed?: (newName: string) => void; extraActions?: ResourceActionItem[]; disabled?: boolean; mode?: 'menu' | 'inline' | 'detail'; appUrl?: string | null;
}) {
  const [operation, setOperation] = useState<Operation | null>(null);
  const [value, setValue] = useState('');
  const [remove, del] = useDeleteHfRepositoryMutation();
  const [rename, ren] = useRenameHfRepositoryMutation();
  const [visibility, vis] = useSetHfVisibilityMutation();
  const [lifecycle, life] = useHfLifecycleMutation();
  const [sleep, sl] = useSetHfSleepMutation();
  const busy = del.isLoading || ren.isLoading || vis.isLoading || life.isLoading || sl.isLoading;
  const managed = resource.kind === 'spaces' && !!sdk && sdk.toLowerCase() !== 'static';
  const status = stage?.toUpperCase() ?? '';
  const select = (op: Operation) => { setOperation(op); setValue(op === 'rename' ? resource.name : op === 'sleep' ? '3600' : ''); };
  const canSubmit = operation === 'delete' ? value === resource.name : operation === 'rename' ? valid(value.trim()) && value.trim().toLowerCase() !== resource.name.toLowerCase()
    : operation === 'sleep' ? /^(-1|[1-9][0-9]*)$/.test(value) && Number(value) <= 2147483647 : true;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!operation || busy || disabled || !canSubmit) return;
    try {
      let result: Receipt;
      if (operation === 'delete') result = await remove(resource).unwrap();
      else if (operation === 'rename') result = await rename({ ...resource, newName: value.trim() }).unwrap();
      else if (operation === 'visibility') result = await visibility({ ...resource, privateRepository: privateValue !== true }).unwrap();
      else if (operation === 'sleep') result = await sleep({ ...resource, seconds: Number(value) }).unwrap();
      else result = await lifecycle({ ...resource, action: operation }).unwrap();
      reportReceipt(result, operation === 'delete' ? 'Repository deleted' : operation === 'rename' ? 'Repository renamed' : 'Change accepted');
      setOperation(null);
      if (operation === 'delete') onDeleted?.();
      if (operation === 'rename' && result.synced) onRenamed?.(value.trim());
      onChanged?.();
    } catch (err) { toast.error(errorMessage(err)); }
  };
  const primary: Action = status === 'PAUSED' ? 'resume' : status === 'SLEEPING' ? 'wake' : status === 'STOPPED' ? 'start' : status === 'RUNNING' || status === 'RUNNING_BUILDING' ? 'stop' : 'restart';
  const primaryLabel = primary === 'wake' ? 'Wake' : primary[0].toUpperCase() + primary.slice(1);
  const primaryIcon = primary === 'stop' ? Square : primary === 'restart' ? RotateCw : primary === 'wake' ? Moon : Play;
  const actions: ResourceActionItem[] = [
    ...extraActions,
    ...(managed ? [
      { label: 'Stop / Pause', icon: Square, onClick: () => select('stop'), disabled: ['STOPPED','PAUSED','SLEEPING'].includes(status) },
      { label: status === 'SLEEPING' ? 'Wake' : status === 'PAUSED' ? 'Resume' : 'Start', icon: Play, onClick: () => select(status === 'SLEEPING' ? 'wake' : status === 'PAUSED' ? 'resume' : 'start'), disabled: status === 'RUNNING' || status === 'RUNNING_BUILDING' },
      { label: 'Restart', icon: RotateCw, onClick: () => select('restart') },
      { label: 'Factory rebuild', icon: Hammer, onClick: () => select('rebuild') },
      { label: 'Sleep timeout', icon: Timer, onClick: () => select('sleep') },
    ] : []),
    ...(resource.kind !== 'buckets' ? [{ label: 'Rename', icon: Pencil, onClick: () => select('rename') }] : []),
    { label: privateValue ? 'Make public' : 'Make private', icon: privateValue ? Unlock : Lock, onClick: () => select('visibility'), disabled: privateValue == null },
    ...(resource.kind !== 'buckets' ? [{ label: 'Delete', icon: Trash2, destructive: true, onClick: () => select('delete') }] : []),
  ];
  const PrimaryIcon = primaryIcon;
  return <div className={mode === 'inline' ? "flex min-w-0 flex-wrap items-center gap-2" : "flex items-center justify-end gap-1 whitespace-nowrap"}>
    {mode === 'inline' ? <>
      <Button size="sm" variant="outline" className="whitespace-nowrap" asChild><a href={hubLink(resource)} target="_blank" rel="noreferrer"><ExternalLink className="size-4" /> Open in Hub</a></Button>
      {actions.map(({ label, icon: Icon, onClick, disabled: itemDisabled, destructive }) => (
        <Button key={label} size="sm" className="whitespace-nowrap" variant={destructive ? 'destructive' : 'outline'} onClick={onClick} disabled={busy || disabled || itemDisabled}>
          <Icon className="size-4 shrink-0" />{label}
        </Button>
      ))}
    </> : <>
      {managed && mode !== 'detail' && <Button size="sm" variant="outline" className="whitespace-nowrap" disabled={busy || disabled} onClick={() => select(primary)}><PrimaryIcon className="size-4 shrink-0" />{primaryLabel}</Button>}
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button size={mode === 'detail' ? 'default' : 'icon'} variant={mode === 'detail' ? 'outline' : 'ghost'} className="whitespace-nowrap" aria-label={`Actions for ${resource.name}`} disabled={busy || disabled}>{busy ? <Loader2 className="size-4 animate-spin" /> : <MoreHorizontal className="size-4" />}{mode === 'detail' && 'More actions'}</Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={6} className={RESOURCE_MENU_CLASS}>
          {mode !== 'detail' && <DropdownMenuItem className={RESOURCE_ITEM_CLASS} asChild><Link to={detailsPath(resource)}><Settings2 /> Manage</Link></DropdownMenuItem>}
          {appUrl && /^https:\/\//i.test(appUrl) && <DropdownMenuItem className={RESOURCE_ITEM_CLASS} asChild><a href={appUrl} target="_blank" rel="noreferrer"><ExternalLink /> Open app</a></DropdownMenuItem>}
          <DropdownMenuItem className={RESOURCE_ITEM_CLASS} asChild><a href={hubLink(resource)} target="_blank" rel="noreferrer"><ExternalLink /> {resource.kind === 'spaces' ? 'Open Hub repository' : 'Open in Hub'}</a></DropdownMenuItem>
          <DropdownMenuSeparator />
          {actions.map(({ label, icon: Icon, onClick, disabled: itemDisabled, destructive }) => (
            <DropdownMenuItem key={label}
              className={`${RESOURCE_ITEM_CLASS} ${destructive ? 'text-destructive focus:text-destructive' : ''}`}
              disabled={busy || disabled || itemDisabled} onSelect={onClick}><Icon />{label}</DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </>}
    <Dialog open={operation !== null} onOpenChange={v => { if (!v && !busy) setOperation(null); }}>
      <DialogContent><DialogHeader><DialogTitle className="capitalize">{operation === 'visibility' ? 'Change visibility' : operation === 'sleep' ? 'Sleep timeout' : operation} — {resource.name}</DialogTitle>
        <DialogDescription>{operation === 'delete' ? 'Permanently delete the remote repository and all its contents. Type its name to confirm.'
          : operation === 'rename' ? 'Rename the remote repository within its current account.'
          : operation === 'visibility' ? privateValue ? 'Making the resource public can expose its contents.' : 'Restrict the resource to authorized users.'
          : operation === 'sleep' ? 'Enter seconds, or -1 to disable sleep where supported. Paid hardware may continue incurring charges.'
          : 'This changes the remote Space runtime. Starting or rebuilding paid hardware can incur charges. The new state may take time to appear.'}</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {(operation === 'delete' || operation === 'rename' || operation === 'sleep') && <Input aria-label={operation === 'sleep' ? 'Sleep seconds' : 'Repository name'} value={value} onChange={e => setValue(e.target.value)} autoFocus />}
          <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={() => setOperation(null)}>Cancel</Button><Button type="submit" variant={operation === 'delete' ? 'destructive' : 'default'} disabled={busy || disabled || !canSubmit}>{busy && <Loader2 className="size-4 animate-spin" />} Confirm</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </div>;
}
