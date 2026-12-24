import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Terminal as TerminalIcon, ExternalLink, RefreshCw, Settings2, Trash2, Plus, Maximize2, Minimize2, MousePointer2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAvailablePanelHeight } from '../../shared/useAvailablePanelHeight';
import { normalizeTerminalUrl, terminalStorageKey, readTerminalConfig } from '../utils/terminalConnection';

export default function SpaceTerminalTab({ accountId, owner, spaceName, appUrl, active = true }: { accountId: string; owner: string; spaceName: string; appUrl?: string | null; active?: boolean }) {
  const storageKey = terminalStorageKey(accountId, owner, spaceName);
  const [url, setUrl] = useState<string | null>(() => {
    const saved = readTerminalConfig(storageKey);
    return saved?.mode === 'web' ? saved.url : null;
  });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [draftUrl, setDraftUrl] = useState('');
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const { ref: panelRef, height } = useAvailablePanelHeight(280, active && !expanded);

  const frame = useRef<HTMLIFrameElement>(null);
  const [loading, setLoading] = useState(true);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!url || !loading) return;
    const timer = window.setTimeout(() => setSlow(true), 12000);
    return () => window.clearTimeout(timer);
  }, [url, revision, loading]);
  useEffect(() => {
    if (!active) { setExpanded(false); setDialogOpen(false); }
  }, [active]);
  useEffect(() => {
    if (!expanded) return;
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setExpanded(false); };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [expanded]);
  function reload() {
    if (!window.confirm('Reload FastTerm? This may disconnect the current terminal.')) return;
    setLoading(true); setSlow(false); setRevision(value => value + 1);
  }

  function openSettings() {
    setDraftUrl(url ?? appUrl ?? '');
    setError('');
    setDialogOpen(true);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const next = normalizeTerminalUrl(draftUrl, 'web', window.location.origin);
      if (url && next !== url && !window.confirm('Change terminal URL and disconnect the current session?')) return;
      localStorage.setItem(storageKey, JSON.stringify({ mode: 'web', url: next }));
      setUrl(next);
      if (next !== url) { setLoading(true); setSlow(false); setRevision(value => value + 1); }
      setDialogOpen(false);
      toast.success('Terminal URL saved');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save the terminal URL.');
    }
  }

  function remove() {
    if (!window.confirm('Remove the saved FastTerm URL and close the session?')) return;
    try {
      localStorage.removeItem(storageKey);
      setUrl(null);
      setExpanded(false);
      toast.success('Terminal URL removed');
    } catch {
      toast.error('Unable to remove the saved terminal URL.');
    }
  }

  return (
    <div
      ref={panelRef}
      style={expanded ? undefined : { height: height ?? 'min(76dvh, 820px)', overflowAnchor: 'none' }}
      className={expanded
        ? 'fixed inset-3 z-50 flex min-h-0 min-w-0 flex-col overflow-hidden rounded-lg border bg-card shadow-xl'
        : 'flex min-h-0 min-w-0 w-full flex-col overflow-hidden rounded-lg border bg-card'}
    >
      {url ? <>
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b px-3 py-2">
          <TerminalIcon className="size-4 shrink-0 text-muted-foreground" />
          <span className="font-medium text-sm">FastTerm</span>
          <span className="min-w-0 truncate text-xs text-muted-foreground" title={url}>{new URL(url).host}</span>
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <Button size="sm" variant="outline" onClick={reload} title="Reload FastTerm (may disconnect the terminal)">
              <RefreshCw className="size-4" /> Reload
            </Button>
            <Button size="sm" variant="outline" asChild>
              <a href={url} target="_blank" rel="noopener noreferrer"><ExternalLink className="size-4" /> Open in new tab</a>
            </Button>
            <Button size="icon" variant="ghost" title="Focus terminal" aria-label="Focus terminal" onClick={()=>frame.current?.focus()}><MousePointer2 className="size-4"/></Button>
            <Button size="sm" variant="outline" onClick={openSettings}><Settings2 className="size-4" /> Edit URL</Button>
            <Button size="icon" variant="ghost" aria-label={expanded ? 'Restore terminal size' : 'Expand terminal'} title={expanded ? 'Restore terminal size' : 'Expand terminal'} onClick={() => setExpanded(value => !value)}>
              {expanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
            </Button>
            <Button size="icon" variant="ghost" className="text-destructive" aria-label="Remove terminal URL" title="Remove terminal URL" onClick={remove}>
              <Trash2 className="size-4" />
            </Button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-hidden w-full">
          <iframe
            ref={frame}
            key={revision}
            onLoad={()=>{setLoading(false);setSlow(false);}}
            loading="eager"
            allow="clipboard-read; clipboard-write; fullscreen"
            allowFullScreen
            tabIndex={0}
            src={url}
            title={`FastTerm terminal for ${owner}/${spaceName}`}
            className="block h-full w-full border-0 bg-background"
            sandbox="allow-scripts allow-same-origin allow-forms allow-downloads allow-popups allow-popups-to-escape-sandbox allow-modals allow-pointer-lock allow-storage-access-by-user-activation"
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="shrink-0 border-t px-3 py-2 text-xs text-muted-foreground">
          {loading ? <span className="flex items-center gap-2"><Loader2 className="size-3 animate-spin"/>{slow?'Still loading. If sign-in is blocked, open FastTerm in a new tab.':'Loading FastTerm…'}</span> : 'Sign in inside FastTerm. Click inside the terminal for keyboard focus. If embedding or login fails, use Open in new tab.'}
        </div>
      </> : (
        <div className="grid min-h-0 flex-1 place-items-center overflow-auto p-6 text-center">
          <div className="space-y-3">
            <div className="mx-auto grid size-12 place-items-center rounded-xl border bg-muted/40">
              <TerminalIcon className="size-6 text-muted-foreground" />
            </div>
            <h3 className="font-semibold">Connect FastTerm</h3>
            <p className="max-w-sm text-sm text-muted-foreground">Add the FastTerm web URL to sign in and use its terminal here.</p>
            <Button onClick={openSettings}><Plus className="size-4" /> Add terminal URL</Button>
          </div>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>FastTerm URL</DialogTitle>
            <DialogDescription>Set the web application address for {owner}/{spaceName}. FastTerm handles authentication inside the frame.</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={save}>
            <div className="space-y-1.5">
              <Label htmlFor="hf-terminal-url">Web application URL</Label>
              <Input
                id="hf-terminal-url"
                type="url"
                value={draftUrl}
                onChange={event => { setDraftUrl(event.target.value); setError(''); }}
                placeholder="https://your-space.hf.space/"
                required
                autoComplete="off"
              />
            </div>
            {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
            <DialogFooter>
              <Button variant="outline" type="button" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit">Save & open</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
