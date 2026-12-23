import { useState } from 'react';
import type { FormEvent } from 'react';
import { AlertTriangle, Eye, EyeOff, KeyRound, Loader2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { saveSecret, importSecrets, errorMessage } from './secretsApi';
import type { Delivery, SecretMetadata } from './secretsApi';
import { parseHosts, parseImport, SECRET_NAME, validateValue } from './secretUtils';

interface Props {
  orgId: string;
  records: SecretMetadata[];
  mode: 'create' | 'rotate' | 'import';
  secret?: SecretMetadata;
  onClose: () => void;
  onSaved: () => void;
}

export default function SecretEditor({ orgId, records, mode, secret, onClose, onSaved }: Props) {
  const [name, setName] = useState(secret?.name ?? '');
  const [delivery, setDelivery] = useState<Delivery>(secret?.delivery === 'env' ? 'env' : 'proxy');
  const [hostText, setHostText] = useState(secret?.hosts.join(', ') ?? '');
  const [value, setValue] = useState('');
  const [show, setShow] = useState(false);
  const [multiline, setMultiline] = useState(false);
  const [allowAll, setAllowAll] = useState(false);
  const [acceptDirect, setAcceptDirect] = useState(false);
  const [acceptOverwrite, setAcceptOverwrite] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const wildcard = hostText.split(/[\s,]+/).includes('*');
  const batch = mode === 'import';

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setError('');
    try {
      const hosts = parseHosts(hostText, delivery, allowAll);
      if (delivery === 'env' && !acceptDirect) throw new Error('Confirm direct delivery risk.');
      if (!value.length) throw new Error('Enter a value or import content.');
      if (batch) {
        const values = parseImport(value);
        for (const secretValue of Object.values(values)) validateValue(secretValue, delivery);
        if (records.some((r) => Object.prototype.hasOwnProperty.call(values, r.name)) && !acceptOverwrite)
          throw new Error('Import includes existing names. Confirm replacement.');
        setBusy(true);
        await importSecrets(orgId, { delivery, hosts, values });
        toast.success('Secrets imported');
      } else {
        if (!SECRET_NAME.test(name)) throw new Error('Use a valid environment variable name.');
        if (mode === 'create' && records.some((r) => r.name === name)) throw new Error('Name already exists. Use Rotate instead.');
        validateValue(value, delivery);
        setBusy(true);
        await saveSecret(orgId, name, { delivery, hosts, value });
        toast.success(mode === 'rotate' ? 'Secret replaced' : 'Secret saved');
      }
      setValue('');
      onSaved();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <DialogContent showCloseButton={!busy} className="sm:max-w-xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {batch ? <Upload className="size-4 text-blue-500" /> : <KeyRound className="size-4 text-amber-500" />}
            {batch ? 'Import secrets' : mode === 'rotate' ? 'Rotate / replace secret' : 'Add secret'}
          </DialogTitle>
          <DialogDescription>Values are write-only. Instabox does not return saved credentials.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {!batch && <div className="space-y-1.5">
            <Label htmlFor="secret-name">Name</Label>
            <Input id="secret-name" value={name} onChange={(e) => setName(e.target.value)}
              placeholder="SERVICE_API_KEY" disabled={busy || mode === 'rotate'} autoComplete="off" required />
          </div>}
          <div className="grid gap-1.5">
            <Label htmlFor="secret-delivery">Delivery</Label>
            <select id="secret-delivery" className="border-input bg-background h-9 rounded-md border px-3 text-sm"
              value={delivery} disabled={busy} onChange={(e) => { setDelivery(e.target.value as Delivery); setAcceptDirect(false); }}>
              <option value="proxy">Proxy — HTTPS headers</option>
              <option value="env">Direct — environment / file</option>
            </select>
          </div>
          {delivery === 'proxy' ? <div className="space-y-1.5">
            <Label htmlFor="secret-hosts">Allowed hosts</Label>
            <Input id="secret-hosts" value={hostText} onChange={(e) => { setHostText(e.target.value); setAllowAll(false); }}
              placeholder="api.example.com, github.com" disabled={busy} />
            <p className="text-muted-foreground text-xs">Separate exact hostnames with commas or spaces.</p>
            {wildcard && <label className="flex items-start gap-2 rounded-md border border-amber-500/40 p-2 text-xs">
              <input type="checkbox" checked={allowAll} onChange={(e) => setAllowAll(e.target.checked)} disabled={busy} />
              <span><AlertTriangle className="inline size-3 text-amber-500" /> I understand every public HTTPS host can receive this credential.</span>
            </label>}
          </div> : <label className="flex items-start gap-2 rounded-md border border-amber-500/40 p-2 text-xs">
            <input type="checkbox" checked={acceptDirect} onChange={(e) => setAcceptDirect(e.target.checked)} disabled={busy} />
            <span>Any process in an assigned sandbox may read or copy the actual direct value. I understand the risk.</span>
          </label>}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="secret-value">{batch ? 'File content' : 'New value'}</Label>
              {!batch && <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => { setMultiline(!multiline); setShow(false); }}>
                {multiline ? 'Single line' : 'Multiline'}
              </Button>}
            </div>
            {batch || multiline ? <Textarea id="secret-value" value={value} onChange={(e) => setValue(e.target.value)}
              autoComplete="off" spellCheck={false} className="min-h-28 font-mono" disabled={busy}
              placeholder={batch ? 'KEY=value\nANOTHER_KEY=value' : ''} /> :
              <div className="flex gap-2">
                <Input id="secret-value" type={show ? 'text' : 'password'} value={value} autoComplete="new-password"
                  spellCheck={false} onChange={(e) => setValue(e.target.value)} disabled={busy} />
                <Button type="button" size="icon" variant="outline" disabled={busy} title={show ? 'Hide value' : 'Show value'}
                  aria-label={show ? 'Hide value' : 'Show value'} onClick={() => setShow(!show)}>
                  {show ? <EyeOff /> : <Eye />}
                </Button>
              </div>}
            {batch && <>
              <input type="file" aria-label="Load dotenv or JSON file" accept=".env,.txt,.json,text/plain,application/json"
                disabled={busy} className="block max-w-full text-xs" onChange={async (e) => {
                  const file = e.target.files?.[0]; e.target.value = '';
                  if (!file) return;
                  if (file.size > 2 * 1024 * 1024) { setError('File exceeds 2 MiB.'); return; }
                  try { setValue(await file.text()); setError(''); } catch { setError('Unable to read file.'); }
                }} />
              <p className="text-muted-foreground text-xs">Literal NAME=value lines or a JSON string map. No shell expansion; use JSON for multiline values. The pasted content is visible.</p>
              <label className="flex gap-2 text-xs items-start">
                <input type="checkbox" checked={acceptOverwrite} onChange={(e) => setAcceptOverwrite(e.target.checked)} disabled={busy} />
                Allow replacement of existing names in this batch.
              </label>
            </>}
            {!batch && multiline && <p className="text-muted-foreground text-xs">Multiline input is visible. Values are never returned after saving.</p>}
          </div>
          {error && <p role="alert" className="text-destructive border-destructive/30 rounded-md border p-2 text-sm">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="size-4 animate-spin" />}
              {batch ? 'Import batch' : mode === 'rotate' ? 'Replace secret' : 'Save secret'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
