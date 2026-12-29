import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Check, Clock, Copy, KeyRound, Plus, RefreshCw, Trash2, ShieldCheck, Tag, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { authApi, type ApiKey, type CreatedApiKey, type ScopeOption } from '@/features/auth/api/authApi';

import SettingsLayout from '../components/SettingsLayout';
import type { SettingsPageProps } from '../settings.types';

function date(value: string | null) {
  return value ? new Date(value).toLocaleString() : 'Never';
}

export default function ApiKeysPage({ section }: SettingsPageProps) {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [name, setName] = useState('');
  const [days, setDays] = useState('30');
  const [scopes, setScopes] = useState<ScopeOption[]>([]);
  const [selected, setSelected] = useState<string[]>(['inventory:read']);
  const privileged = scopes.some((scope) => scope.privileged && selected.includes(scope.id));
  function toggleScope(scope: ScopeOption, checked: boolean) {
    setSelected((old) => checked ? [...old, scope.id] : old.filter((id) => id !== scope.id));
    if (checked && scope.privileged && Number(days) > 30) setDays('30');
  }
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState<CreatedApiKey | null>(null);
  const [revoke, setRevoke] = useState<ApiKey | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try { const [keys, catalog] = await Promise.all([authApi.listKeys(), authApi.listScopes()]); setKeys(keys); setScopes(catalog); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to load API keys.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || busy || created || !selected.length || !scopes.length) return;
    setBusy(true);
    try {
      const result = await authApi.createKey(name.trim(), Number(days), selected);
      setCreated(result);
      setName('');
      setKeys((previous) => [result.key, ...previous]);
      toast.success('API key created');
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Creation failed'); }
    finally { setBusy(false); }
  }
  async function revokeSelected() {
    if (!revoke || busy) return;
    setBusy(true);
    try {
      await authApi.revokeKey(revoke.id);
      setRevoke(null);
      toast.success('API key revoked');
      await refresh();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Revocation failed'); }
    finally { setBusy(false); }
  }
  async function copy() {
    if (!created) return;
    try { await navigator.clipboard.writeText(created.secret); toast.success('API key copied'); }
    catch { toast.error('Clipboard unavailable. Select and copy the key manually.'); }
  }

  return (
    <SettingsLayout section={section} actions={
      <Button variant="outline" disabled={loading || busy} onClick={() => void refresh()}>
        <RefreshCw className={loading ? 'animate-spin' : ''} /> Refresh
      </Button>
    }>
      <section className="bg-card space-y-4 rounded-xl border p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold"><KeyRound className="size-4 text-amber-600 dark:text-amber-400" /> Create an API key</h2>
      <p className="text-muted-foreground text-sm">Authenticate integrations using the X-API-Key header.</p>
      <form onSubmit={(event) => void create(event)} className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="min-w-0 flex-1 space-y-1 text-sm">
          <span className="flex items-center gap-2"><Tag className="size-4 text-blue-500" /> Key name</span>
          <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Backup service" maxLength={100} required />
        </label>
        <label className="space-y-1 text-sm">
          <span className="flex items-center gap-2"><Clock className="size-4 text-amber-500" /> Expires in</span>
          <select className="border-input bg-background h-8 w-full rounded-lg border px-2 text-sm" value={days} onChange={(event) => setDays(event.target.value)}>
            <option value="7">7 days</option>
            <option value="30">30 days</option>
            {!privileged && <option value="90">90 days</option>}
          </select>
        </label>
        </div>
        <fieldset className="space-y-2 rounded-md border p-3" disabled={busy || loading || !!created}>
          <legend className="flex items-center gap-2 px-1 text-sm font-medium"><ShieldCheck className="size-4 text-emerald-600" /> Permission scopes</legend>
          <p className="text-muted-foreground text-xs">Select only the permissions the integration needs.</p>
          <div className="grid max-h-72 gap-3 overflow-y-auto sm:grid-cols-2">
            {scopes.map((scope) => (
              <label key={scope.id} className="flex cursor-pointer items-start gap-2 text-sm">
                <input type="checkbox" className="mt-1 size-4 shrink-0 accent-primary" checked={selected.includes(scope.id)}
                  onChange={(event) => toggleScope(scope, event.target.checked)} />
                <span><span className="font-medium">{scope.label}</span>
                  <span className="text-muted-foreground block text-xs">{scope.description}</span></span>
              </label>
            ))}
          </div>
          {privileged && <p role="alert" className="text-destructive text-xs">Management permissions may expose credentials, modify infrastructure or execute commands. Maximum expiry: 30 days.</p>}
        </fieldset>
        <Button type="submit" disabled={busy || loading || !!created || !name.trim() || !selected.length || !scopes.length}><Plus /> Create key</Button>
      </form>
      <p className="text-muted-foreground text-xs">Keys are limited to selected scopes. Legacy unscoped keys are revoked. Store keys in a service secret manager, never in frontend code.</p>
      {created && (
        <div role="status" className="bg-muted/50 space-y-3 rounded-lg border p-3">
          <div className="text-sm font-semibold">Copy your new API key</div>
          <p className="text-muted-foreground text-xs">It is shown only once. Store it in a secret manager before dismissing.</p>
          <div className="flex items-center gap-2">
            <Input aria-label="New API key" className="font-mono text-xs" value={created.secret} readOnly onFocus={(e) => e.target.select()} />
            <Button variant="outline" onClick={() => void copy()}><Copy /> Copy</Button>
          </div>
          <Button variant="outline" size="sm" onClick={() => setCreated(null)}><Check /> Done</Button>
        </div>
      )}
      </section>
      <section className="bg-card space-y-4 rounded-xl border p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold"><KeyRound className="size-4 text-amber-600 dark:text-amber-400" /> Your API keys</h2>
      {error && <p role="alert" className="text-destructive text-sm">{error}</p>}
      {loading ? <p role="status" className="text-muted-foreground text-sm">Loading keys…</p> :
       !error && !keys.length ? <p className="text-muted-foreground rounded-md border border-dashed py-5 text-center text-sm">No API keys created yet.</p> : (
        <div className="divide-y rounded-md border">
          {keys.map((key) => {
            const status = key.revokedAt ? 'Revoked' : new Date(key.expiresAt).getTime() <= Date.now() ? 'Expired' : 'Active';
            return (
              <div key={key.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="break-all text-sm font-medium">{key.name}</span>
                    <span className="bg-muted text-muted-foreground rounded-md px-2 py-0.5 text-xs">{status}</span>
                  </div>
                  <div className="text-muted-foreground mt-1 font-mono text-xs">{key.prefix}••••••••</div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {key.scopes?.length ? key.scopes.map((scope) => <span key={scope} className="bg-muted rounded px-2 py-0.5 font-mono text-xs">{scope}</span>) : <span className="text-muted-foreground text-xs">No permissions (legacy)</span>}
                  </div>
                  <div className="text-muted-foreground mt-1 text-xs">Expires: {date(key.expiresAt)} · Last used: {date(key.lastUsedAt)}</div>
                </div>
                {status === 'Active' && <Button variant="destructive" size="sm" disabled={busy} onClick={() => setRevoke(key)}><Trash2 /> Revoke</Button>}
              </div>
            );
          })}
        </div>
      )}
      <AlertDialog open={!!revoke} onOpenChange={(open) => { if (!open && !busy) setRevoke(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke {revoke?.name}?</AlertDialogTitle>
            <AlertDialogDescription>Applications using this key will no longer be able to authenticate. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}><X /> Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={(event) => { event.preventDefault(); void revokeSelected(); }}><Trash2 /> Revoke key</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </section>
    </SettingsLayout>
  );
}
