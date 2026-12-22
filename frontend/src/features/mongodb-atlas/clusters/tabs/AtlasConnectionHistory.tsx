import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useGetAtlasConnectionHistoryQuery } from '../../connections/api/atlasConnectionApi';

export default function AtlasConnectionHistory({
  clusterId,
}: {
  clusterId: string;
}) {
  const query = useGetAtlasConnectionHistoryQuery(clusterId, {
    refetchOnMountOrArgChange: true,
  });
  const tests = query.currentData ?? [];
  const latencies = tests.flatMap((t) =>
    t.latencyMs == null ? [] : [t.latencyMs]
  );
  const peak = Math.max(1, ...latencies);
  return (
    <Card className="p-5">
      <header className="flex items-center justify-between">
        <h2 className="font-semibold">Connection health</h2>
        <Button
          variant="outline"
          disabled={query.isFetching}
          onClick={() => query.refetch()}
        >
          Refresh
        </Button>
      </header>
      <p className="text-muted-foreground text-sm">
        Up to 50 recent manual tests on this server since startup. Run a test
        from Connections.
      </p>
      {query.isError ? (
        <p role="alert">Unable to load test history.</p>
      ) : query.isLoading ? (
        <p>Loading…</p>
      ) : !tests.length ? (
        <p>No tests recorded.</p>
      ) : (
        <>
          <p>
            {tests.filter((t) => t.success).length} of {tests.length} passed
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  {['Tested', 'Profile', 'Result', 'Ping', 'Total time'].map(
                    (label) => (
                      <th className="p-2" key={label}>
                        {label}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {tests.map((t) => (
                  <tr key={t.connectionId + t.testedAt} className="border-t">
                    <td className="p-2">
                      {new Date(t.testedAt).toLocaleString()}
                    </td>
                    <td className="p-2">{t.connectionName}</td>
                    <td className={t.success ? 'p-2' : 'text-destructive p-2'}>
                      {t.status}
                    </td>
                    <td className="p-2">
                      {t.latencyMs == null ? (
                        '—'
                      ) : (
                        <>
                          <meter
                            min={0}
                            max={peak}
                            value={t.latencyMs}
                            aria-label="Ping in milliseconds"
                          />{' '}
                          {t.latencyMs} ms
                        </>
                      )}
                    </td>
                    <td className="p-2">{t.durationMs} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  );
}
