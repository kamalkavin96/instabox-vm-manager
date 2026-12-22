# Atlas inventory and data explorer

Open MongoDB Atlas → Overview to see the local inventory. Sync enabled accounts starts a background run. Progress counts completed account attempts, including failures. Existing synchronous operations remain available. The Overview polls every four seconds and refreshes inventory after completion.

The API accepts POST and GET at `/api/v1/mongodb/atlas/sync-jobs`. A second background request on the same application instance returns 409 while a job runs. Each instance retains its latest 20 completed jobs in memory. Restarts discard history and interrupt active work. Multi-instance deployments need sticky routing to see a consistent history. PostgreSQL advisory locks still coordinate individual accounts between instances.

Account operations use at most the smaller of `mongodb.atlas.sync.max-concurrency` and half of `spring.datasource.hikari.maximum-pool-size`, rounded down. Configure at least two pool connections. The repository defaults allow two simultaneous advisory locks. A busy response means the operation can be retried after other operations finish.

## Investigating a failed sync

- When the returned count differs from the reported count, pagination starts over once. A second mismatch fails that fetch. Previously completed changes in the run remain.
- When a known cluster ID differs from the incoming ID for the same name, the existing local record and profiles are preserved and sync fails for that cluster. Verify the remote deployment identity and review the local profiles before removing a stale record. Local deletion also removes its profiles. Recreate required profiles for the replacement after syncing.
- Cluster → Monitoring shows manual test results for existing profiles. Each instance retains the latest 1,000 tests across clusters and returns up to 50 per cluster. Ping measures the database command. Total time includes client setup and optional version lookup.
- Cluster → Backup shows the last synchronized flags. This view does not check individual snapshots.

## Optional read-only explorer

The explorer is disabled by default. Use a dedicated saved connection with read access limited to the intended data. The explorer key grants access to data readable through that profile. It is shared by key holders. Restrict who can change the saved profile.

Set the following Spring properties through the backend deployment configuration.

| Property | Value |
| --- | --- |
| `mongodb.atlas.explorer.connection-id` | Local saved connection UUID from the cluster connections API |
| `mongodb.atlas.explorer.key` | A separate randomly generated secret of at least 32 characters |

Keep the key out of frontend environment files. Use HTTPS or local development. For cross-origin deployments allow the request header `X-Atlas-Explorer-Key` for the trusted frontend origin. Exclude that header, URI export keys, and explorer response bodies from request tracing.

Open Cluster → Connections → Read-only data explorer. Select the enabled profile and enter the explorer key. Select a database and collection to preview documents or index definitions. Clear session removes the displayed data and key. Hiding the browser tab also clears them.

The explorer shows up to 200 names per level, 100 index definitions and 101 pages of 10 documents ordered by ID. Documents above 32 KiB show a placeholder. Pages are independent reads and may shift as data changes. There are no write or arbitrary command endpoints.
