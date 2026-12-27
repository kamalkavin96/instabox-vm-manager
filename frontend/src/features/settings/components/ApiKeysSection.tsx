import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Copy, KeyRound, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { authApi, type ApiKey, type CreatedApiKey } from '@/features/auth/api/authApi';

function date(value: string | null) {
  return value ? new Date(value).toLocaleString() : 'Never';
}

export default function ApiKeysSection() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [name, setName] = useState('');
  const [days, setDays] = useState('90');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState<CreatedApiKey | null>(null);
  const [revoke, setRevoke] = useState<ApiKey | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try { setKeys(await authApi.listKeys()); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to load API keys.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || busy || created) return;
    setBusy(true);
    try {
      const result = await authApi.createKey(name.trim(), Number(days));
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
    <section className="space-y-4 rounded-md border p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-semibold"><KeyRound className="size-4" /> API keys</h2>
          <p className="text-muted-foreground mt-1 text-sm">Authenticate other apps and services using the X-API-Key header.</p>
        </div>
        <Button variant="outline" size="icon" title="Refresh API keys" aria-label="Refresh API keys" disabled={loading || busy} onClick={() => void refresh()}>
          <RefreshCw className={loading ? 'animate-spin' : ''} />
        </Button>
      </div>
      <form onSubmit={(event) => void create(event)} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="min-w-0 flex-1 space-y-1 text-sm">
          <span>Key name</span>
          <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Backup service" maxLength={100} required />
        </label>
        <label className="space-y-1 text-sm">
          <span>Expires in</span>
          <select className="border-input bg-background h-8 w-full rounded-lg border px-2 text-sm" value={days} onChange={(event) => setDays(event.target.value)}>
            <option value="7">7 days</option>
            <option value="30">30 days</option>
            <option value="90">90 days</option>
            <option value="180">180 days</option>
            <option value="365">365 days</option>
          </select>
        </label>
        <Button type="submit" disabled={busy || loading || !!created || !name.trim()}><Plus /> Create key</Button>
      </form>
      <p className="text-muted-foreground text-xs">Keys have full administrative REST API access. Only use them in trusted services; do not put them in frontend code.</p>
      {created && (
        <div role="status" className="bg-muted/50 space-y-3 rounded-lg border p-3">
          <div className="text-sm font-semibold">Copy your new API key</div>
          <p className="text-muted-foreground text-xs">It is shown only once. Store it in a secret manager before dismissing.</p>
          <div className="flex items-center gap-2">
            <Input aria-label="New API key" className="font-mono text-xs" value={created.secret} readOnly onFocus={(e) => e.target.select()} />
            <Button variant="outline" onClick={() => void copy()}><Copy /> Copy</Button>
          </div>
          <Button variant="outline" size="sm" onClick={() => setCreated(null)}>Done</Button>
        </div>
      )}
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
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={(event) => { event.preventDefault(); void revokeSelected(); }}>Revoke key</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
