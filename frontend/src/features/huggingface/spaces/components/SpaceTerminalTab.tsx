import { useState, type FormEvent } from 'react';
import { Terminal as TerminalIcon, ExternalLink, RefreshCw, Settings2, Trash2, Plus, Maximize2, Minimize2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAvailablePanelHeight } from '../../shared/useAvailablePanelHeight';
import { normalizeTerminalUrl, terminalStorageKey, readTerminalConfig } from '../utils/terminalConnection';

export default function SpaceTerminalTab({ accountId, owner, spaceName, appUrl }: { accountId: string; owner: string; spaceName: string; appUrl?: string | null }) {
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
  const { ref: panelRef, height } = useAvailablePanelHeight(750, !expanded);

  function openSettings() {
    setDraftUrl(url ?? appUrl ?? '');
    setError('');
    setDialogOpen(true);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const next = normalizeTerminalUrl(draftUrl, 'web', window.location.origin);
      localStorage.setItem(storageKey, JSON.stringify({ mode: 'web', url: next }));
      setUrl(next);
      setRevision(value => value + 1);
      setDialogOpen(false);
      toast.success('Terminal URL saved');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save the terminal URL.');
    }
  }

  function remove() {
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
      style={expanded ? undefined : { height: height ?? 'min(70dvh, 720px)' }}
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
            <Button size="sm" variant="outline" onClick={() => setRevision(value => value + 1)} title="Reload FastTerm (may disconnect the terminal)">
              <RefreshCw className="size-4" /> Reload
            </Button>
            <Button size="sm" variant="outline" asChild>
              <a href={url} target="_blank" rel="noopener noreferrer"><ExternalLink className="size-4" /> Open in new tab</a>
            </Button>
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
            key={revision}
            src={url}
            title={`FastTerm terminal for ${owner}/${spaceName}`}
            className="block h-full w-full border-0 bg-background"
            sandbox="allow-scripts allow-same-origin allow-forms allow-downloads"
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="shrink-0 border-t px-3 py-2 text-xs text-muted-foreground">
          Sign in inside FastTerm. If the page refuses to load, check its framing policy or use Open in new tab.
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
