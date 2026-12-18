import { Globe, Copy, ExternalLink } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import {
  useGetCloudflareWorkerDomainsQuery,
  useGetCloudflareAccountSubdomainQuery,
  useGetCloudflareWorkerSubdomainQuery,
} from '../api/cloudflareWorkerApi';

import type { CloudflareWorker, WorkerDomain } from '../types/worker.types';

import {
  extractArray,
  copyToClipboard,
  getWorkerIdentifier,
} from '../utils/worker.utils';

interface WorkerDomainsProps {
  worker: CloudflareWorker;
}

const validHostname = (hostname: string): boolean =>
  /^[a-z0-9.-]+$/i.test(hostname) && hostname.includes('.');

export function WorkerDomains({ worker }: WorkerDomainsProps) {
  const args = getWorkerIdentifier(worker);

  const domains = useGetCloudflareWorkerDomainsQuery(worker.accountId);

  const accountSubdomain = useGetCloudflareAccountSubdomainQuery(
    worker.accountId
  );

  const subdomain = useGetCloudflareWorkerSubdomainQuery(args);

  const customDomains = extractArray<WorkerDomain>(
    domains.data,
    'domains',
    'items',
    'result'
  ).filter((domain) => domain.service === worker.name);

  const accountName =
    typeof accountSubdomain.data?.subdomain === 'string'
      ? accountSubdomain.data.subdomain
      : null;

  const enabled = subdomain.data?.enabled === true;

  const workerHostname = accountName
    ? `${worker.name}.${accountName}.workers.dev`
    : null;

  const hostnames = [
    ...(workerHostname && enabled
      ? [
          {
            hostname: workerHostname,
            type: 'Workers.dev',
          },
        ]
      : []),

    ...customDomains.map((domain) => ({
      hostname: domain.hostname,
      type: 'Custom Domain',
    })),
  ];

  const loading =
    domains.isLoading || accountSubdomain.isLoading || subdomain.isLoading;

  const error =
    domains.isError || accountSubdomain.isError || subdomain.isError;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Globe className="size-5" />
          Domains
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-3">
        {loading && (
          <p className="text-muted-foreground text-sm">Loading domains...</p>
        )}

        {error && (
          <p className="text-destructive rounded-lg border p-3 text-sm">
            Some domain information could not be loaded.
          </p>
        )}

        {!loading && !error && hostnames.length === 0 && (
          <p className="text-muted-foreground py-8 text-center">
            No enabled domains found.
          </p>
        )}

        {hostnames.map(({ hostname, type }) => (
          <div
            key={`${type}-${hostname}`}
            className="flex flex-wrap items-center gap-3 rounded-lg border p-3"
          >
            <Globe className="text-muted-foreground size-5" />

            <div className="min-w-0 flex-1">
              <p className="font-medium break-all">{hostname}</p>

              <Badge variant="secondary" className="mt-1">
                {type}
              </Badge>
            </div>

            <Button
              variant="ghost"
              size="icon"
              aria-label="Copy hostname"
              onClick={() => copyToClipboard(hostname, 'Hostname')}
            >
              <Copy className="size-4" />
            </Button>

            {validHostname(hostname) && (
              <Button variant="outline" size="sm" asChild>
                <a
                  href={`https://${hostname}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open
                  <ExternalLink className="size-4" />
                </a>
              </Button>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
