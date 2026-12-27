import { authFetch } from '@/features/auth/api/authTransport';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { apiUrl, isPrivateTransport } from '../common/api/atlasTransport';
import { useGetAtlasConnectionsQuery } from '../connections/api/atlasConnectionApi';

interface Selection {
  database?: string;
  collection?: string;
  page: number;
  indexes?: boolean;
}
interface Result extends Selection {
  items: string[];
  more: boolean;
}

export default function AtlasExplorer({ clusterId }: { clusterId: string }) {
  const profiles = useGetAtlasConnectionsQuery(clusterId).currentData;
  const [profile, setProfile] = useState('');
  const [key, setKey] = useState('');
  const [result, setResult] = useState<Result>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef<AbortController | null>(null);

  function close() {
    pending.current?.abort();
    setBusy(false);
    setResult(undefined);
    setError('');
    setKey('');
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) close();
    };
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', close);
    return () => {
      pending.current?.abort();
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', close);
    };
  }, []);

  async function browse(selection: Selection) {
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError('');
    try {
      const url = apiUrl(
        '/clusters/' + encodeURIComponent(clusterId) + '/explorer'
      );
      if (!window.isSecureContext || !isPrivateTransport(url))
        throw new Error('Use HTTPS or localhost.');
      const response = await authFetch(url, {
        method: 'POST',
        cache: 'no-store',
        redirect: 'error',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'X-Atlas-Explorer-Key': key,
        },
        body: JSON.stringify({ connectionId: profile, ...selection }),
      });
      if (!response.ok)
        throw new Error(
          response.status === 403
            ? 'Check explorer configuration, profile and key.'
            : 'Unable to read selection. Check connection and permissions.'
        );
      const { items, more } = await response.json();
      if (!controller.signal.aborted) setResult({ ...selection, items, more });
    } catch (e) {
      if (!controller.signal.aborted)
        setError(e instanceof Error ? e.message : 'Request failed.');
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  if (!profiles?.length) return null;
  const { database, collection, page = 0 } = result ?? {};
  return (
    <Card className="min-w-0 gap-3 p-5">
      <h2 className="font-semibold">Read-only data explorer</h2>
      {!result && (
        <>
          <p className="text-muted-foreground text-sm">
            Requires a server-enabled connection and a separate explorer key.
            Switching tabs clears the session.
          </p>
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void browse({ page: 0 });
            }}
          >
            <select
              className="bg-background rounded border px-2"
              aria-label="Explorer connection"
              value={profile}
              disabled={busy}
              onChange={(e) => setProfile(e.target.value)}
            >
              <option value="">Choose a profile</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.connectionName}
                </option>
              ))}
            </select>
            <input
              className="rounded border px-3"
              aria-label="Explorer key"
              type="password"
              autoComplete="off"
              placeholder="Explorer key"
              disabled={busy}
              value={key}
              onChange={(e) => setKey(e.target.value)}
            />
            <Button disabled={!key || !profile || busy}>
              Browse databases
            </Button>
          </form>
        </>
      )}
      {(result || busy || key) && (
        <Button variant="outline" className="w-fit" onClick={close}>
          Clear session
        </Button>
      )}
      {busy && <p role="status">Loading…</p>}
      {error && <p role="alert">{error}</p>}
      {result && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              disabled={busy}
              variant="link"
              onClick={() => browse({ page: 0 })}
            >
              Databases
            </Button>
            {database && (
              <Button
                disabled={busy}
                variant="link"
                onClick={() => browse({ database, page: 0 })}
              >
                {database}
              </Button>
            )}
            {collection && <span>{collection}</span>}
          </div>
          {!result.items.length && <p>No results</p>}
          {!collection ? (
            <div className="flex flex-wrap gap-2">
              {result.items.map((name) => (
                <Button
                  key={name}
                  disabled={busy}
                  variant="outline"
                  onClick={() =>
                    browse(
                      database
                        ? { database, collection: name, page: 0 }
                        : { database: name, page: 0 }
                    )
                  }
                >
                  {name}
                </Button>
              ))}
              {result.more && <p>Showing the first 200 names.</p>}
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <Button
                  variant={result.indexes ? 'outline' : 'default'}
                  disabled={busy}
                  onClick={() => browse({ database, collection, page: 0 })}
                >
                  Documents
                </Button>
                <Button
                  variant={result.indexes ? 'default' : 'outline'}
                  disabled={busy}
                  onClick={() =>
                    browse({ database, collection, page: 0, indexes: true })
                  }
                >
                  Indexes
                </Button>
              </div>
              {result.items.map((doc, i) => (
                <pre
                  key={i}
                  className="bg-muted max-h-72 overflow-auto rounded p-3 text-xs
                    break-all whitespace-pre-wrap"
                >
                  {doc}
                </pre>
              ))}
              {result.indexes ? (
                <p>Showing up to 100 index definitions.</p>
              ) : (
                <div className="flex items-center gap-3">
                  <Button
                    disabled={busy || !page}
                    onClick={() =>
                      browse({ database, collection, page: page - 1 })
                    }
                  >
                    Previous
                  </Button>
                  Page {page + 1}
                  <Button
                    disabled={busy || !result.more}
                    onClick={() =>
                      browse({ database, collection, page: page + 1 })
                    }
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </Card>
  );
}
