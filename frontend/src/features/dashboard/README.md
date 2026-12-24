# Cloud Manager dashboard

## Data boundaries
The dashboard reads the application's existing inventory GET endpoints. It does
not perform provider sync operations, start machines, fetch credentials, read
environment variable values, make SSH connections or create databases. Model
and dataset scans are opt-in because those endpoints communicate with the Hub.
The repository scan is limited to 20 accounts and 1,000 analyzed rows per
account/kind; totals are account/repository records and can include shared repos.
No external analytics or chart dependency is required.

## Add a provider
1. Register the provider navigation group (including its icon) normally.
2. Add one `Adapter` in `data/providerAdapters.ts`. Use `list` for an array
   endpoint or `page` for an inventory with `content` and `totalElements`
   (or `total`). Nested responses can declare multiple parts.
3. Classify each source as a resource, account, scope, or auxiliary record.
   Set the appropriate `href` to your existing inventory route and optionally
   use a verified, internal detail route with encoded identifiers. Use the
   adapter's `names`, `regions`, explicit state mapper, metrics and signals.
   Missing fields remain unreported; do not translate unknown states into healthy.
4. Add a fixture for the new response shape and test empty, error and partial
   pagination cases. No dashboard component or Redux store change is needed.

The shared query endpoint isolates each provider's result, caps network
concurrency at four, times out requests after 15 seconds, limits paginated
analysis to five pages of 100 records per source, and analyzes up to 1,000
records from non-paginated arrays. Reported totals remain separate from the
analyzed sample. Partial/failed sources display their status, not a false zero.
Only normalized fields enter the dashboard query cache. No raw response JSON
or provider credential fields are persisted by this feature.

## Interpreting the dashboard
- Resource records are inventory records, not a deduplicated count of physical
  workloads: a virtual machine and its Docker containers are separate layers.
- A provider's reported deployment/provisioning state is not actual uptime.
- Capacity metrics are reported allocations or reported storage; they are not
  instantaneous CPU, RAM, network, database or application usage. Metrics with
  different units/semantics are kept separate. Object storage can be approximate.
- Deployment history, accounts and organizational scopes are shown separately.
- The trend is an in-memory history of complete reads for the current browser
  session, not a persistent telemetry collection system.
- Data freshness is measured from the stored resource synchronization timestamp.
  A refresh reads inventory again; use each provider's existing Sync action to
  request new remote data where supported.
- Secrets, D1, policies, account billing, live per-VM Docker inventory for OCI,
  and unimplemented provider inventories are not queried by the dashboard.

The user can adjust the refresh interval; the default is manual refresh.
