import { useState } from 'react';
import { AlertTriangle, Globe, LockKeyhole, Plus, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { DirectReference, SecretMetadata, Selection } from './secretsApi';
import { errorMessage } from './secretsApi';
import { directSelection, proxySelection, SECRET_NAME } from './secretUtils';

interface EditorProps {
  kind: 'proxy' | 'direct';
  metadata: Record<string, unknown>;
  secrets: SecretMetadata[];
  onSave: (body: Selection) => Promise<void>;
  onClose: () => void;
}
interface Row { id: number; secret: string; env: string; file: string }

export default function MachineSecretSelections({ kind, metadata, secrets, onSave, onClose }: EditorProps) {
  const currentProxy = proxySelection(metadata);
  const currentDirect = directSelection(metadata);
  const known = kind === 'proxy' ? currentProxy !== undefined : currentDirect !== undefined;
  const [mode, setMode] = useState<'all' | 'none' | 'selected'>(currentProxy?.mode ?? 'selected');
  const [names, setNames] = useState<string[]>(currentProxy?.names ?? []);
  const initialRows = (currentDirect ?? []).map((r, index) => ({
    id: index + 1, secret: r.secret, env: r.env ?? '', file: r.file ?? '',
  }));
  const [refs, setRefs] = useState<Row[]>(initialRows);
  const [nextId, setNextId] = useState(initialRows.length + 1);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const proxyOptions = secrets.filter((s) => s.delivery === 'proxy').map((s) => s.name);
  const directOptions = secrets.filter((s) => s.delivery === 'env').map((s) => s.name);
  const allProxyOptions = [...new Set([...proxyOptions, ...names])].sort();

  function changeRow(id: number, body: Partial<Row>) {
    setRefs((old) => old.map((r) => r.id === id ? { ...r, ...body } : r));
    setConfirm(false);
  }
  function addRow() {
    setRefs((old) => [...old, { id: nextId, secret: '', env: '', file: '' }]);
    setNextId((id) => id + 1);
    setConfirm(false);
  }
  async function save() {
    if (!confirm || busy) return;
    setError('');
    try {
      let body: Selection;
      if (kind === 'proxy') {
        if (mode === 'selected' && !names.length) throw new Error('Select at least one proxy secret, or choose None.');
        if (mode === 'selected' && names.some((n) => !proxyOptions.includes(n)))
          throw new Error('Remove unavailable or wrong-delivery names before saving.');
        body = { secrets: mode === 'all' ? 'all' : mode === 'none' ? [] : names };
      } else {
        const destinations = new Set<string>();
        const directSecrets: DirectReference[] = refs.map((row) => {
          if (!directOptions.includes(row.secret)) throw new Error('Select an available direct secret for every row.');
          const env = row.env.trim(), file = row.file.trim();
          if (!env && !file) throw new Error('Each reference requires an environment variable or file destination.');
          if (env) {
            if (!SECRET_NAME.test(env) || destinations.has('env:' + env)) throw new Error('Invalid or duplicate variable destination.');
            destinations.add('env:' + env);
          }
          if (file) {
            if (file.startsWith('~') || /[\\\x00-\x1f\x7f]/.test(file) ||
                file.split('/').some((part) => !part.trim() || part === '.' || part === '..') || destinations.has('file:' + file))
              throw new Error('Use unique, safe paths relative to the sandbox home.');
            destinations.add('file:' + file);
          }
          return { secret: row.secret, ...(env ? { env } : {}), ...(file ? { file } : {}) };
        });
        body = { directSecrets };
      }
      setBusy(true);
      await onSave(body);
      onClose();
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }

  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
    <DialogContent showCloseButton={!busy} className="sm:max-w-3xl max-h-[90dvh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          {kind === 'proxy' ? <Globe className="size-4 text-blue-500" /> : <LockKeyhole className="size-4 text-violet-500" />}
          {kind === 'proxy' ? 'Replace proxy selection' : 'Replace direct references'}
        </DialogTitle>
        <DialogDescription>This saves the complete {kind} selection. The other delivery type is not changed.</DialogDescription>
      </DialogHeader>
      {!known && <div role="alert" className="flex gap-2 rounded-md border border-amber-500/40 p-2 text-xs">
        <AlertTriangle className="size-4 text-amber-500 shrink-0" />
        The current selection format was not recognized. Inspect the provider metadata before replacing it; selections not included here will be removed.
      </div>}
      {kind === 'proxy' ? <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          {(['all','selected','none'] as const).map((option) => <button key={option} type="button"
            disabled={busy} aria-pressed={mode === option} onClick={() => { setMode(option); setConfirm(false); }}
            className={'rounded-md border p-3 text-sm font-medium ' + (mode === option ? 'border-primary bg-primary/10 text-primary' : 'hover:bg-muted')}>
            {option === 'all' ? 'All proxy' : option === 'selected' ? 'Selected' : 'None'}
          </button>)}
        </div>
        <p className="text-xs text-muted-foreground">{mode === 'all' ? 'Includes current and future proxy secrets only.' : mode === 'none' ? 'Remove every proxy secret from this sandbox.' : 'Select all names that the sandbox should keep.'}</p>
        {mode === 'selected' && <div className="max-h-60 overflow-auto divide-y rounded-md border">
          {allProxyOptions.map((name) => <label key={name} className="flex items-center gap-2 p-2">
            <input type="checkbox" disabled={busy} checked={names.includes(name)} onChange={(e) => {
              setNames((old) => e.target.checked ? [...old, name] : old.filter((n) => n !== name)); setConfirm(false);
            }} />
            <span className="font-mono text-xs break-all flex-1">{name}</span>
            {!proxyOptions.includes(name) && <Badge variant="outline" className="text-amber-500">Unavailable</Badge>}
          </label>)}
          {!allProxyOptions.length && <p className="text-muted-foreground p-3 text-sm">No proxy secrets in this organization.</p>}
        </div>}
      </div> : <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-muted-foreground text-xs">Actual credentials may be read by any process in the sandbox.</p>
          <Button size="sm" variant="outline" onClick={addRow} disabled={busy || refs.length >= 64 || directOptions.length === 0}><Plus /> Reference</Button>
        </div>
        <div className="max-h-[44dvh] overflow-auto divide-y rounded-md border">
          {refs.map((row) => <div key={row.id} className="grid items-end gap-2 p-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
            <label className="text-xs space-y-1 min-w-0"><span>Secret</span>
              <select value={row.secret} disabled={busy} onChange={(e) => {
                const secret = e.target.value; changeRow(row.id, { secret, env: row.env || (!row.file ? secret : '') });
              }} className="border-input bg-background h-9 w-full rounded-md border px-2 text-xs">
                <option value="">Select secret</option>
                {[...new Set([...directOptions, ...(row.secret ? [row.secret] : [])])].sort().map((name) =>
                  <option key={name} value={name}>{name}{directOptions.includes(name) ? '' : ' (unavailable)'}</option>)}
              </select>
            </label>
            <label className="text-xs space-y-1"><span>Variable (optional)</span><Input value={row.env} disabled={busy}
              placeholder="DATABASE_URL" onChange={(e) => changeRow(row.id, { env: e.target.value })} /></label>
            <label className="text-xs space-y-1"><span>File (optional)</span><Input value={row.file} disabled={busy}
              placeholder=".config/service/key.json" onChange={(e) => changeRow(row.id, { file: e.target.value })} /></label>
            <Button variant="ghost" className="text-destructive" size="icon" aria-label="Remove reference" title="Remove reference" disabled={busy}
              onClick={() => { setRefs((old) => old.filter((r) => r.id !== row.id)); setConfirm(false); }}><Trash2 /></Button>
          </div>)}
          {!refs.length && <p className="p-4 text-sm text-muted-foreground">No direct references. Saving this empty selection removes all existing direct references.</p>}
        </div>
        <p className="text-muted-foreground text-xs">{refs.length}/64 references. File destinations are relative to the sandbox home; use variable and/or file.</p>
      </div>}
      <label className="flex items-start gap-2 rounded-md border p-2 text-xs">
        <input type="checkbox" checked={confirm} disabled={busy} onChange={(e) => setConfirm(e.target.checked)} />
        I understand this replaces the entire {kind} selection, including removal of omitted references.
      </label>
      {error && <p role="alert" className="text-destructive text-sm">{error}</p>}
      <DialogFooter>
        <Button variant="outline" disabled={busy} onClick={onClose}>Cancel</Button>
        <Button disabled={busy || !confirm} onClick={() => void save()}><Save /> {busy ? 'Saving…' : 'Save selection'}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
