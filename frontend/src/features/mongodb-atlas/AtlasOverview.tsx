import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useGetAtlasAccountsSummaryQuery } from './accounts/api/atlasAccountApi';
import { atlasBaseApi, ATLAS_CACHE } from './common/api/atlasBaseApi';
import { ATLAS_API_BASE_PATH } from './common/constants/atlas.constants';
import { ATLAS_ROUTES } from './common/constants/atlas.routes';

interface Job {
  id: string;
  startedAt: string;
  finishedAt: string | null;
  status: 'SYNCING' | 'SUCCESS' | 'PARTIAL_SUCCESS' | 'FAILED';
  completed: number;
  total: number;
  failed: number;
  partial: number;
}

const url = ATLAS_API_BASE_PATH + '/sync-jobs';
const jobsApi = atlasBaseApi.injectEndpoints({
  endpoints: (builder) => ({
    atlasJobs: builder.query<Job[], void>({ query: () => url }),
    startAtlasJob: builder.mutation<Job, void>({
      query: () => ({ url, method: 'POST' }),
    }),
  }),
});

export default function AtlasOverview() {
  const summary = useGetAtlasAccountsSummaryQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const jobs = jobsApi.useAtlasJobsQuery(undefined, {
    pollingInterval: 4000,
    refetchOnMountOrArgChange: true,
  });
  const [start, request] = jobsApi.useStartAtlasJobMutation();
  const latest = jobs.data?.[0];
  const dispatch = useDispatch();
  const refreshed = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (latest?.finishedAt && refreshed.current !== latest.id) {
      refreshed.current = latest.id;
      dispatch(atlasBaseApi.util.invalidateTags([...ATLAS_CACHE.ALL]));
    }
  }, [latest, dispatch]);
  const s = summary.data;
  const running = latest?.status === 'SYNCING';
  const metrics = s
    ? ([
        ['Accounts', s.totalAccounts, ATLAS_ROUTES.ACCOUNTS],
        ['Organizations', s.totalOrganizations, ATLAS_ROUTES.ORGANIZATIONS],
        ['Projects', s.totalProjects, ATLAS_ROUTES.PROJECTS],
        ['Clusters', s.totalClusters, ATLAS_ROUTES.CLUSTERS],
      ] as const)
    : [];
  return (
    <main className="space-y-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Atlas overview</h1>
          <p className="text-muted-foreground text-sm">
            Saved inventory across all accounts
          </p>
        </div>
        <Button
          disabled={
            !s?.enabledAccounts ||
            running ||
            request.isLoading ||
            jobs.isLoading
          }
          onClick={async () => {
            await start();
            await jobs.refetch();
          }}
        >
          {running ? 'Syncing…' : 'Sync enabled accounts'}
        </Button>
      </header>
      {summary.isLoading && <p>Loading inventory…</p>}
      {summary.isError && (
        <Button variant="outline" onClick={() => summary.refetch()}>
          Retry inventory
        </Button>
      )}
      {s && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {metrics.map(([name, count, path]) => (
              <Link key={name} to={path}>
                <Card className="hover:border-primary gap-2 p-5">
                  <span className="text-muted-foreground text-sm">{name}</span>
                  <strong className="text-3xl tabular-nums">{count}</strong>
                </Card>
              </Link>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="gap-3 p-5">
              <h2 className="font-semibold">Deployment tiers</h2>
              {Object.entries({
                Free: s.freeClusters,
                Flex: s.flexClusters,
                Dedicated: s.dedicatedClusters,
                Unknown: s.unknownClusters,
              }).map(([label, n]) => (
                <div
                  key={label}
                  className="grid grid-cols-[6rem_1fr_3rem] items-center gap-2
                    text-sm"
                >
                  {label}
                  <progress
                    aria-label={label}
                    className="h-2 w-full accent-emerald-600"
                    max={s.totalClusters || 1}
                    value={n}
                  />
                  <span className="text-right">{n}</span>
                </div>
              ))}
            </Card>
            <Card className="gap-3 p-5 text-sm">
              <h2 className="text-base font-semibold">Account health</h2>
              <p>
                {s.enabledAccounts} enabled · {s.disabledAccounts} disabled ·{' '}
                {s.syncingAccounts} syncing
              </p>
              <p>
                {s.invalidCredentialAccounts} with invalid credentials ·{' '}
                {s.accessDeniedAccounts} denied access
              </p>
              <p>{s.totalConnections} saved connections</p>
              <Link className="underline" to={ATLAS_ROUTES.ACCOUNTS}>
                Manage accounts
              </Link>
            </Card>
          </div>
        </>
      )}
      <Card className="gap-3 p-5">
        <h2 className="font-semibold">Background sync history</h2>
        <p className="text-muted-foreground text-sm">
          The last 20 runs on this server since startup. You can leave this page
          during sync.
        </p>
        {request.isError && !running && (
          <p role="alert">
            Could not start sync. Check the current run and retry.
          </p>
        )}
        {jobs.isError && <p role="alert">History unavailable. Retrying…</p>}
        {!jobs.isError && jobs.data?.length === 0 && (
          <p>No background runs yet.</p>
        )}
        {jobs.data?.map((job) => (
          <div
            key={job.id}
            className="flex flex-wrap justify-between gap-2 border-t pt-3
              text-sm"
          >
            <time dateTime={job.startedAt}>
              {new Date(job.startedAt).toLocaleString()}
            </time>
            <span>
              {job.completed}/{job.total} accounts
            </span>
            {job.finishedAt && (
              <span>
                {job.failed} failed · {job.partial} partial ·{' '}
                {Math.round(
                  (Date.parse(job.finishedAt) - Date.parse(job.startedAt)) /
                    1000
                )}
                s
              </span>
            )}
            <strong>{job.status.replaceAll('_', ' ')}</strong>
          </div>
        ))}
      </Card>
    </main>
  );
}
