import { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, KeyRound, Loader2, RefreshCw, Upload, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { getSpaceEnvironment, saveSpaceEnvironment, type SpaceEnvironment, type EnvironmentResult } from '../api/spaceOperationsApi';
import { MAX_IMPORT_BYTES, parseEnvironmentImport, validateEnvironmentEntries, type EnvironmentEntry, type EnvironmentKind } from '../utils/spaceEnvironmentImport';
import type { HuggingFaceSpaceIdentifier } from '../types/space.types';

export default function SpaceEnvironmentTab({ identifier }: { identifier: HuggingFaceSpaceIdentifier }) {
  const { accountId, owner, spaceName } = identifier;
  const [environment, setEnvironment] = useState<SpaceEnvironment | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [kind, setKind] = useState<EnvironmentKind>('SECRET');
  const [mode, setMode] = useState<'single' | 'bulk'>('single');
  const [name, setName] = useState('');
  const [value, setValue] = useState('');
  const [showValue, setShowValue] = useState(false);
  const [entries, setEntries] = useState<EnvironmentEntry[]>([]);
  const [filename, setFilename] = useState('');
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<EnvironmentResult[]>([]);
  const [editing, setEditing] = useState<{ kind: EnvironmentKind; key: string } | null>(null);
  const [editValue, setEditValue] = useState('');
  const [revealEditSecret, setRevealEditSecret] = useState(false);
  const [editError, setEditError] = useState('');
  const [visibleVariables, setVisibleVariables] = useState<Set<string>>(() => new Set());
  const activeLoad = useRef<AbortController | null>(null);
  const activeSave = useRef<AbortController | null>(null);
  const fileVersion = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    activeLoad.current?.abort();
    const controller = new AbortController();
    activeLoad.current = controller;
    setLoading(true);
    setLoadError('');
    setVisibleVariables(new Set());
    try {
      const data = await getSpaceEnvironment({ accountId, owner, spaceName }, controller.signal);
      if (!controller.signal.aborted) setEnvironment(data);
    } catch (error) {
      if (!controller.signal.aborted) {
        setLoadError(error instanceof Error ? error.message : 'Could not load environment.');
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [accountId, owner, spaceName]);

  useEffect(() => {
    void refresh();
    return () => {
      activeLoad.current?.abort();
      activeSave.current?.abort();
      fileVersion.current++;
    };
  }, [refresh]);

  function clearImport() {
    fileVersion.current++;
    setEntries([]);
    setFilename('');
    if (fileInput.current) fileInput.current.value = '';
  }
  function changeKind(next: EnvironmentKind) {
    setKind(next);
    setValue('');
    setShowValue(false);
    setFormError('');
    clearImport();
  }
  function changeMode(next: 'single' | 'bulk') {
    setMode(next);
    setName('');
    setValue('');
    setShowValue(false);
    setFormError('');
    clearImport();
    setResults([]);
  }
  async function loadFile(file: File | undefined) {
    const version = ++fileVersion.current;
    setEntries([]);
    setFilename('');
    setFormError('');
    if (!file) return;
    try {
      if (file.size > MAX_IMPORT_BYTES) throw new Error('File exceeds 512 KiB.');
      const lower = file.name.toLowerCase();
      const format = lower.endsWith('.json') ? 'json' : /(?:^|\.)env(?:\..+)?$/.test(lower) ? 'env' : null;
      if (!format) throw new Error('Select a .json or .env file.');
      const text = await file.text();
      if (version !== fileVersion.current) return;
      setEntries(parseEnvironmentImport(text, format, kind));
      setFilename(file.name);
    } catch (error) {
      if (version === fileVersion.current) setFormError(error instanceof Error ? error.message : 'Could not read file.');
    }
  }

  async function save() {
    if (activeSave.current) return;
    setFormError('');
    setResults([]);
    let payload: EnvironmentEntry[];
    try { payload = validateEnvironmentEntries(mode === 'single' ? [{ kind, key: name.trim(), value }] : entries); }
    catch (error) { setFormError(error instanceof Error ? error.message : 'Invalid entries.'); return; }
    const controller = new AbortController();
    activeSave.current = controller;
    setBusy(true);
    // Submitted values leave UI state immediately, even if the response is uncertain.
    setName('');
    setValue('');
    setShowValue(false);
    clearImport();
    try {
      const status = await saveSpaceEnvironment({ accountId, owner, spaceName }, payload, controller.signal);
      if (!controller.signal.aborted) {
        setResults(status);
        void refresh();
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setFormError((error instanceof Error ? error.message : 'Update not confirmed.') + ' Check the Space before retrying; some changes may already be applied.');
        void refresh();
      }
    } finally {
      if (activeSave.current === controller) activeSave.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  function openEdit(itemKind: EnvironmentKind, key: string, existingValue = '') {
    if (activeSave.current) return;
    setEditing({ kind: itemKind, key });
    setEditValue(itemKind === 'VARIABLE' ? existingValue : '');
    setRevealEditSecret(false);
    setEditError('');
  }

  function closeEdit() {
    if (activeSave.current) return;
    setEditing(null);
    setEditValue('');
    setRevealEditSecret(false);
    setEditError('');
  }

  async function saveEdit() {
    if (!editing || activeSave.current) return;
    if (editing.kind === 'SECRET' && !editValue.length) {
      setEditError('Enter a replacement secret value. The current value cannot be retrieved.');
      return;
    }
    let payload: EnvironmentEntry[];
    try { payload = validateEnvironmentEntries([{ ...editing, value: editValue }]); }
    catch (error) { setEditError(error instanceof Error ? error.message : 'Invalid entry.'); return; }
    setEditError('');
    const controller = new AbortController();
    activeSave.current = controller;
    setBusy(true);
    // Never keep a submitted replacement secret in the dialog state.
    setEditValue('');
    setRevealEditSecret(false);
    try {
      const result = await saveSpaceEnvironment({ accountId, owner, spaceName }, payload, controller.signal);
      if (controller.signal.aborted) return;
      const item = result[0];
      if (item?.status === 'APPLIED') {
        setEditing(null);
        setResults(result);
        setFormError('');
      } else {
        setEditError((item?.message ?? 'Update not confirmed.') + ' Check the Space before retrying.');
      }
      void refresh();
    } catch (error) {
      if (!controller.signal.aborted) {
        setEditError((error instanceof Error ? error.message : 'Update not confirmed.') + ' Verify the remote value before retrying.');
        void refresh();
      }
    } finally {
      if (activeSave.current === controller) activeSave.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  const applied = results.filter(item => item.status === 'APPLIED').length;
  return <div className="space-y-4">
    <section className="rounded-xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5">
        <div>
          <h3 className="font-semibold">Environment configuration</h3>
          <p className="mt-1 text-sm text-muted-foreground">Update variables and write-only secrets on this Space.</p>
        </div>
        <div className="flex gap-1 rounded-lg border p-1">
          <Button type="button" size="sm" variant={mode === 'single' ? 'secondary' : 'ghost'} disabled={busy} onClick={() => changeMode('single')}>Single entry</Button>
          <Button type="button" size="sm" variant={mode === 'bulk' ? 'secondary' : 'ghost'} disabled={busy} onClick={() => changeMode('bulk')}>Bulk import</Button>
        </div>
      </div>
      <div className="space-y-4 p-5">
        <div className="rounded-lg border bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
          Variables can be publicly visible on Hugging Face. Use secrets for credentials. Updates may restart the Space and existing names are overwritten.
        </div>
        <div className="space-y-2">
          <Label>Target type {mode === 'bulk' ? '(for .env or flat JSON)' : ''}</Label>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant={kind === 'SECRET' ? 'default' : 'outline'} disabled={busy} onClick={() => changeKind('SECRET')}><KeyRound /> Secret</Button>
            <Button type="button" variant={kind === 'VARIABLE' ? 'default' : 'outline'} disabled={busy} onClick={() => changeKind('VARIABLE')}>Variable</Button>
          </div>
        </div>
        {mode === 'single' ? <form className="space-y-4" onSubmit={event => { event.preventDefault(); void save(); }} autoComplete="off">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="hf-env-name">Name</Label><Input id="hf-env-name" placeholder="ENVIRONMENT_KEY" value={name} maxLength={128} onChange={event => setName(event.target.value)} autoComplete="off" spellCheck={false} disabled={busy} required /></div>
            <div className="space-y-2">
              <Label htmlFor="hf-env-value">Value</Label>
              <div className="flex gap-2">
                <Input id="hf-env-value" type={kind === 'SECRET' && !showValue ? 'password' : 'text'} value={value} onChange={event => setValue(event.target.value)} disabled={busy} autoComplete="new-password" spellCheck={false} maxLength={16384} placeholder={kind === 'SECRET' ? 'Write-only secret' : 'Variable value'} />
                {kind === 'SECRET' && <Button type="button" size="icon" variant="outline" aria-label={showValue ? 'Hide input' : 'Show input'} onClick={() => setShowValue(s => !s)} disabled={busy}>{showValue ? <EyeOff /> : <Eye />}</Button>}
              </div>
            </div>
          </div>
          <Button type="submit" disabled={busy || !name.trim()}>{busy && <Loader2 className="animate-spin" />} Save {kind === 'SECRET' ? 'secret' : 'variable'}</Button>
        </form> : <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="hf-env-import">JSON or .env file</Label>
            <Input id="hf-env-import" ref={fileInput} type="file" accept=".json,.env,text/plain,application/json" disabled={busy} onChange={event => void loadFile(event.target.files?.[0])} />
            <p className="text-xs text-muted-foreground">Up to 100 entries, 512 KiB file. JSON supports maps, key/value arrays, or grouped variables and secrets. Variable booleans and numbers are converted to strings; secrets require strings. The preview shows names only.</p>
            <details className="rounded-lg border px-3 py-2 text-sm">
              <summary className="cursor-pointer font-medium">Supported formats</summary>
              <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded bg-muted p-3 text-xs">{'{"variables":{"APP_MODE":"production","FEATURE_ENABLED":true,"PORT":7860},"secrets":{"API_TOKEN":"replace-me"}}\n\n# .env — selected target type applies to every key\nAPP_MODE=production\nAPI_TOKEN="replace-me"'}</pre>
            </details>
          </div>
          {entries.length > 0 && <div className="rounded-lg border">
            <div className="flex flex-wrap justify-between gap-2 border-b p-3 text-sm">
              <span className="font-medium break-all">{filename}</span>
              <span className="text-muted-foreground">{entries.filter(entry => entry.kind === 'VARIABLE').length} variables · {entries.filter(entry => entry.kind === 'SECRET').length} secrets</span>
            </div>
            <div className="max-h-56 overflow-auto">
              {entries.map(entry => <div key={entry.key} className="flex items-center justify-between gap-2 border-b px-3 py-2 last:border-b-0"><span className="break-all font-mono text-xs">{entry.key}</span><Badge variant="outline">{entry.kind === 'SECRET' ? 'Secret' : 'Variable'}</Badge></div>)}
            </div>
          </div>}
          <Button type="button" disabled={busy || !entries.length} onClick={() => void save()}>{busy ? <Loader2 className="animate-spin" /> : <Upload />} Import {entries.length || ''} {entries.length === 1 ? 'entry' : 'entries'}</Button>
          {!!entries.length && <Button type="button" variant="ghost" disabled={busy} onClick={clearImport}>Clear file</Button>}
        </div>}
        {busy && <p className="text-sm text-muted-foreground" role="status">Saving to Hugging Face. Keep this tab open until results arrive.</p>}
        {formError && <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{formError}</div>}
        {results.length > 0 && <div role="status" className="rounded-lg border">
          <div className="border-b p-3 text-sm font-medium">{applied} of {results.length} entries saved. {results.length > applied ? 'Review remaining entries before retrying.' : ''}</div>
          <div className="max-h-64 overflow-auto">
            {results.map(item => <div key={item.key} className="flex flex-wrap items-center gap-2 border-b p-3 text-xs last:border-b-0"><span className="min-w-0 flex-1 break-all font-mono">{item.key}</span><Badge variant={item.status === 'APPLIED' ? 'secondary' : 'outline'}>{item.status.replaceAll('_', ' ')}</Badge><span className="text-muted-foreground">{item.message}</span></div>)}
          </div>
        </div>}
      </div>
    </section>
    <section className="rounded-xl border bg-card">
      <div className="flex items-center justify-between gap-3 border-b p-5">
        <h3 className="font-semibold">Current environment</h3>
        <Button type="button" variant="outline" disabled={loading || busy} onClick={() => void refresh()}><RefreshCw className={loading ? 'animate-spin' : ''} /> Refresh</Button>
      </div>
      {loadError && <p role="alert" className="border-b px-5 py-3 text-sm text-destructive">{loadError}{environment ? ' Showing the last loaded environment.' : ''}</p>}
      {loading && !environment ? <div role="status" className="flex items-center gap-2 p-5 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Loading environment…</div> :
        environment && <div className="grid gap-5 p-5 lg:grid-cols-2">
          <div className="min-w-0 space-y-3"><h4 className="text-sm font-medium">Variables <Badge variant="outline">{environment.variables.length}</Badge></h4>
            {environment.variables.length === 0 ? <p className="text-sm text-muted-foreground">No variables configured.</p> : <div className="divide-y rounded-lg border">{environment.variables.map(item => <div key={item.key} className="flex items-start justify-between gap-2 p-3">
              <div className="min-w-0 flex-1"><p className="break-all font-mono text-xs font-medium">{item.key}</p><p className="mt-1 whitespace-pre-wrap break-all font-mono text-xs text-muted-foreground">{visibleVariables.has(item.key) ? item.value || '(empty)' : '••••••••'}</p></div>
              <Button type="button" size="icon-sm" variant="ghost" disabled={busy} aria-label={visibleVariables.has(item.key) ? 'Hide variable value' : 'Show variable value'} onClick={() => setVisibleVariables(previous => { const next = new Set(previous); if (next.has(item.key)) next.delete(item.key); else next.add(item.key); return next; })}>{visibleVariables.has(item.key) ? <EyeOff /> : <Eye />}</Button>
              <Button type="button" size="sm" variant="outline" disabled={busy || loading || !!loadError} onClick={() => openEdit('VARIABLE', item.key, item.value)} title={`Edit variable ${item.key}`}><Pencil className="size-3.5" /> Edit</Button>
            </div>)}</div>}
          </div>
          <div className="min-w-0 space-y-3"><h4 className="text-sm font-medium">Secrets <Badge variant="outline">{environment.secrets.length}</Badge></h4>
            {environment.secrets.length === 0 ? <p className="text-sm text-muted-foreground">No secrets configured.</p> : <div className="divide-y rounded-lg border">{environment.secrets.map(item => <div key={item.key} className="flex items-center justify-between gap-2 p-3"><span className="min-w-0 flex-1 break-all font-mono text-xs font-medium">{item.key}</span><div className="flex shrink-0 flex-wrap items-center justify-end gap-2"><Badge variant="outline"><KeyRound className="size-3" /> Write-only</Badge><Button type="button" size="sm" variant="outline" disabled={busy || loading || !!loadError} onClick={() => openEdit('SECRET', item.key)} title={`Replace secret ${item.key}`}><Pencil className="size-3.5" /> Edit</Button></div></div>)}</div>}
          </div>
        </div>}
    </section>
    <Dialog open={editing !== null} onOpenChange={open => { if (!open) closeEdit(); }}>
      <DialogContent className="sm:max-w-lg" showCloseButton={!busy}
        onEscapeKeyDown={event => { if (busy) event.preventDefault(); }}
        onPointerDownOutside={event => { if (busy) event.preventDefault(); }}>
        <DialogHeader>
          <DialogTitle>{editing?.kind === 'SECRET' ? 'Replace secret' : 'Edit variable'}</DialogTitle>
          <DialogDescription>{editing?.kind === 'SECRET' ? 'The existing secret is write-only. Enter a new value to replace it.' : 'Update the value of this environment variable. Changes may restart the Space.'}</DialogDescription>
        </DialogHeader>
        {editing && <form className="space-y-4" autoComplete="off" onSubmit={event => { event.preventDefault(); void saveEdit(); }}>
          <div className="space-y-2">
            <Label htmlFor="hf-edit-key">Name</Label>
            <Input id="hf-edit-key" value={editing.key} readOnly className="font-mono" />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="hf-edit-value">{editing.kind === 'SECRET' ? 'Replacement value' : 'Value'}</Label>
              {editing.kind === 'SECRET' && <Button type="button" size="sm" variant="ghost" disabled={busy} aria-pressed={revealEditSecret} onClick={() => setRevealEditSecret(value => !value)}>{revealEditSecret ? <EyeOff /> : <Eye />} {revealEditSecret ? 'Hide' : 'Show / multiline'}</Button>}
            </div>
            {editing.kind === 'SECRET' && !revealEditSecret ?
              <Input id="hf-edit-value" type="password" autoComplete="new-password" spellCheck={false} maxLength={16384} value={editValue} disabled={busy} onChange={event => setEditValue(event.target.value)} placeholder="Enter a new secret" /> :
              <Textarea id="hf-edit-value" rows={4} autoComplete="off" spellCheck={false} maxLength={16384} value={editValue} disabled={busy} onChange={event => setEditValue(event.target.value)} />}
          </div>
          {editError && <p role="alert" className="text-sm text-destructive">{editError}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={busy} onClick={closeEdit}>Cancel</Button>
            <Button type="submit" disabled={busy || (editing.kind === 'SECRET' && !editValue.length)}>{busy && <Loader2 className="animate-spin" />} {editing.kind === 'SECRET' ? 'Replace secret' : 'Save changes'}</Button>
          </DialogFooter>
        </form>}
      </DialogContent>
    </Dialog>
  </div>;
}
