import { authFetch } from '@/features/auth/api/authTransport';
import { useEffect, useRef, useState } from 'react';
import {
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useGetAtlasConnectionsQuery } from '../api/atlasConnectionApi';
import type { AtlasConnectionResponse } from '../types/atlasConnection.types';
import { apiUrl, isPrivateTransport } from '../../common/api/atlasTransport';

interface ToolConfig {
  url: string;
  exportEnabled: boolean;
}

function errorMessage(status: number) {
  if (status === 403)
    return 'Export is disabled or the export key is incorrect.';
  if (status === 404) return 'Connection profile not found.';
  return `Request failed (HTTP ${status}). Check the saved profile and backend configuration.`;
}

async function copy(value: string, title: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success(`${title} copied`);
  } catch {
    toast.error(
      'Clipboard unavailable. Select the displayed text and copy manually.'
    );
  }
}

function ConnectionUriRow({
  clusterId,
  profile,
  enabled,
}: {
  clusterId: string;
  profile: AtlasConnectionResponse;
  enabled: boolean;
}) {
  const [opened, setOpened] = useState(false);
  const [exportKey, setExportKey] = useState('');
  const [uri, setUri] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!uri) return;
    const timer = window.setTimeout(() => {
      setUri('');
      setOpened(false);
    }, 60_000);
    return () => window.clearTimeout(timer);
  }, [uri]);

  const pending = useRef<AbortController | null>(null);

  const hide = () => {
    pending.current?.abort();
    setBusy(false);
    setUri('');
    setExportKey('');
    setOpened(false);
    setError('');
  };

  useEffect(() => {
    const conceal = () => {
      if (document.hidden) hide();
    };
    document.addEventListener('visibilitychange', conceal);
    window.addEventListener('pagehide', hide);
    return () => {
      pending.current?.abort();
      document.removeEventListener('visibilitychange', conceal);
      window.removeEventListener('pagehide', hide);
    };
  }, []);

  const reveal = async () => {
    const controller = new AbortController();
    pending.current = controller;
    setError('');
    setBusy(true);
    setUri('');
    try {
      const url = apiUrl(
        `/clusters/${encodeURIComponent(clusterId)}/connections/${encodeURIComponent(profile.id)}/export-uri`
      );
      if (!window.isSecureContext || !isPrivateTransport(url)) {
        throw new Error(
          'Use HTTPS or localhost to reveal saved connection credentials.'
        );
      }
      const response = await authFetch(url, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'X-Atlas-Export-Key': exportKey },
        cache: 'no-store',
        credentials: 'same-origin',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
      });
      if (!response.ok) throw new Error(errorMessage(response.status));
      const value = await response.text();
      if (!/^mongodb(?:\+srv)?:\/\//.test(value)) {
        throw new Error('Invalid connection URI response.');
      }
      if (!controller.signal.aborted) setUri(value);
    } catch (e) {
      if (controller.signal.aborted) return;
      setError(
        e instanceof Error ? e.message : 'Unable to reveal the connection URI.'
      );
    } finally {
      if (!controller.signal.aborted) {
        setExportKey('');
        setBusy(false);
      }
    }
  };

  return (
    <div className="min-w-0 space-y-3 rounded-lg border p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold break-all">
              {profile.connectionName}
            </span>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-7"
              title="Copy connection name"
              aria-label="Copy connection name"
              onClick={() =>
                void copy(profile.connectionName, 'Connection name')
              }
            >
              <Copy className="size-3.5" />
            </Button>
            {profile.defaultConnection && (
              <Badge variant="secondary">Default</Badge>
            )}
          </div>
          <p className="text-muted-foreground text-xs">
            {profile.connectionType} · {profile.authType}
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!enabled && !opened}
          onClick={() => (opened ? hide() : setOpened(true))}
        >
          {opened ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          {opened ? 'Hide' : 'Reveal URI'}
        </Button>
      </div>
      <div className="bg-muted rounded-md p-3">
        <p className="text-muted-foreground mb-1 text-xs font-medium">
          Complete connection URI
        </p>
        {uri ? (
          <>
            <code className="block text-xs break-all select-all">{uri}</code>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void copy(uri, 'Connection URI')}
              >
                <Copy className="size-3.5" /> Copy URI
              </Button>
              <span className="text-muted-foreground text-xs">
                Hidden after 60 seconds. Your clipboard may retain copied
                credentials.
              </span>
            </div>
          </>
        ) : (
          <p className="text-muted-foreground text-xs">
            Saved credentials are hidden.
          </p>
        )}
      </div>
      {opened && !uri && (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void reveal();
          }}
        >
          <label className="min-w-0 flex-1 space-y-1 text-xs font-medium">
            Export key
            <input
              className="bg-background block w-full rounded-md border px-3 py-2
                text-sm"
              type="password"
              autoComplete="off"
              value={exportKey}
              disabled={busy}
              onChange={(event) => setExportKey(event.target.value)}
              placeholder="Enter your connection export key"
            />
          </label>
          <Button disabled={!exportKey || busy} type="submit" size="sm">
            <KeyRound className="size-4" /> {busy ? 'Revealing…' : 'Reveal'}
          </Button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </div>
  );
}

export default function AtlasConnectionToolsCard({
  clusterId,
}: {
  clusterId: string;
}) {
  const profiles = useGetAtlasConnectionsQuery(clusterId);
  const [config, setConfig] = useState<ToolConfig | null>(null);
  const [configError, setConfigError] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      try {
        const response = await authFetch(apiUrl('/connection-tools/compooss'), {
          signal: controller.signal,
          cache: 'no-store',
          credentials: 'same-origin',
        });
        if (!response.ok) throw new Error('Configuration unavailable');
        const data = (await response.json()) as ToolConfig;
        const url = new URL(data.url);
        if (url.protocol !== 'https:' || url.username || url.password)
          throw new Error('Invalid tool URL');
        if (!controller.signal.aborted) setConfig(data);
      } catch {
        if (!controller.signal.aborted) setConfigError(true);
      }
    };
    void load();
    return () => controller.abort();
  }, [refresh]);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle>Compooss &amp; Connection Strings</CardTitle>
            <CardDescription>
              Copy a saved connection profile to use in your hosted MongoDB
              client.
            </CardDescription>
          </div>
          {config && (
            <Button asChild variant="outline" size="sm">
              <a href={config.url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-4" /> Open Compooss
              </a>
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {config && (
          <div
            className="flex flex-wrap items-center gap-2 rounded-lg border p-3"
          >
            <code className="min-w-0 flex-1 text-xs break-all select-all">
              {config.url}
            </code>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              title="Copy Compooss URL"
              aria-label="Copy Compooss URL"
              onClick={() => void copy(config.url, 'Compooss URL')}
            >
              <Copy className="size-4" />
            </Button>
          </div>
        )}
        {configError && (
          <div
            className="text-destructive flex flex-wrap items-center gap-2
              text-sm"
          >
            Compooss configuration unavailable.
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setConfigError(false);
                setConfig(null);
                setRefresh((n) => n + 1);
              }}
            >
              <RefreshCw className="size-4" /> Retry
            </Button>
          </div>
        )}
        {config && !config.exportEnabled && (
          <p className="text-muted-foreground text-xs">
            URI export is disabled. Configure it in the backend to reveal
            credentials.
          </p>
        )}
        {profiles.isLoading && (
          <p className="text-muted-foreground text-sm">
            Loading saved connection profiles…
          </p>
        )}
        {profiles.isError && (
          <Button
            type="button"
            variant="outline"
            onClick={() => void profiles.refetch()}
          >
            Retry saved connections
          </Button>
        )}
        {!profiles.isLoading &&
          !profiles.isError &&
          !profiles.currentData?.length && (
            <p className="text-muted-foreground text-sm">
              Add a saved connection profile below to generate its complete URI.
            </p>
          )}
        <div className="grid gap-3">
          {(profiles.currentData ?? []).map((profile) => (
            <ConnectionUriRow
              key={profile.id}
              clusterId={clusterId}
              profile={profile}
              enabled={!!config?.exportEnabled}
            />
          ))}
        </div>
        <p className="text-muted-foreground text-xs">
          Opening Compooss does not send credentials. Paste the copied URI only
          into your trusted deployment.
        </p>
      </CardContent>
    </Card>
  );
}
