# Instabox bulk virtual machine lifecycle

## Using the feature

1. Open Instabox → Virtual Machines.
2. Use existing organization/state/search filters and select individual rows or
   select all visible rows using the table header checkbox. Clearing filters or
   changing views never silently adds new selected machines.
3. Click **Bulk actions (N)**. The dialog snapshots the selected machine IDs.
4. Select Start, Stop, Suspend, Resume or Sync. Review the action and target
   list, then explicitly press the operation button.
5. Follow the live, per-VM progress. The completed count includes succeeded,
   skipped, failed, unconfirmed and not-submitted rows; it is not a count of
   successful VMs.

| Action | Eligible live state | Result |
|---|---|---|
| Start | Stopped | Start with live vCPU, memory and vault settings. No rescue or automatic minimum-lease acceptance. |
| Stop | Running/ready/active | Graceful stop, 30-second provider shutdown timeout. |
| Suspend | Running/ready/active | Suspend via the existing provider operation. |
| Resume | Suspended/paused | Resume using the live vault setting. |
| Sync | Any valid live state | Refresh machine details and published port inventory, no SSH. |

Machines with an incompatible state, a pending different desired state, or a
start/resume cooldown are skipped, not submitted; missing required compute or
vault configuration is also skipped. There is no remote destroy or restart
action because neither is exposed as a supported lifecycle operation in the
supplied project. Local inventory deletion is deliberately not part of this batch.

## Progress and resource usage

The browser processes up to ten VMs concurrently, filling available worker
slots as earlier machines finish. The backend additionally limits
concurrent bulk requests to ten per JVM and rejects overlapping bulk
requests for one VM. Each eligible mutation is sent once with the existing
provider idempotency header; there is no automatic retry of a mutation. The
existing RestClient has bounded connection and read timeouts. Confirmation
checks are explicit provider reads, generally once per five seconds for a
two-minute verification window (an in-flight check may finish later). Rate
limit responses back off using the provider retry hint when present. A provider
accepted request is **Verifying**, not **Succeeded**, until its actual target
state is observed. If acceptance or completion is uncertain, the row is
**Unconfirmed**. Sync the machine before manually retrying a lifecycle action.

**Stop queued** prevents unsent requests. It cannot revoke provider requests
that are already submitted, and it allows their verification to finish.
The batch is browser-managed and is not persisted: closing/reloading or
navigating away stops unsent operations and future checks, while already
submitted operations may continue remotely. These limits are process-local,
not a distributed lock across application replicas. The feature does not
create SSH sessions, background polling jobs, threads per VM, or scheduled
status checks. Existing individual lifecycle controls remain supported.

The existing single-machine sync endpoint now also refreshes actual provider
machine details before synchronizing its ports. No database schema or
authentication configuration changes are required.

### Database capacity and rate limits

The supplied Spring datasource has a four-connection Hikari pool by default.
This installer does not increase the shared database pool automatically.
For sustained ten-VM concurrent operation, check the database's connection
quota and, if it permits, set the Spring Boot environment variable
`SPRING_DATASOURCE_HIKARI_MAXIMUM_POOL_SIZE=12` (or configure the existing
`spring.datasource.hikari.maximum-pool-size` property accordingly), then restart
the backend. This allows ten bulk requests and a little headroom for other
queries; other traffic can still consume connections. Avoid increasing the pool
if the database cannot accommodate it.

Ten is an upper bound; browser HTTP connection limits, reverse proxies and
provider rate limits may reduce observed network concurrency. Existing API-key,
owner and global rate limits remain unchanged. A busy provider may still
reject or slow requests; the UI preserves its existing rate-limit handling
and does not automatically retry potentially destructive lifecycle mutations.

## API

Use the same authenticated browser transport or an API key with the existing
`instabox:manage` permission. Existing CSRF, audit, and rate-limiting middleware
apply to both routes. Machine credentials are looked up server-side, never
passed from the browser.

* `POST /api/v1/instabox/machines/{machineId}/bulk-action`
  JSON body: `{"action":"START"}` (also STOP, SUSPEND, RESUME, SYNC).
  Response: `{"outcome":"ACCEPTED|SKIPPED|SYNCED","message":"...","machine":{...}}`.
* `POST /api/v1/instabox/machines/{machineId}/refresh-state`
  Refreshes the local machine inventory from the provider and returns the
  current machine DTO. This is an explicit POST because the local inventory
  is updated.

The endpoints are documented in the existing Swagger UI. API clients should
bound concurrency, use the provider confirmation state, and never blindly
retry a lifecycle mutation after a network timeout.

## Verify and run

The installer embeds the source files and tests. Use `--dry-run` to verify the
source versions, `--verify` for the JDK 25/Maven tests plus the Node 22.13+ queue
tests, and `--build` to typecheck/build Vite and publish Spring Boot static
resources. Source or build errors roll back changes. If using the Vite dev
server (5173), use `--verify` and restart the backend. Test first against
non-critical machines; the automated tests do not call the live provider.

Frontend tests can be repeated using:
```sh
cd frontend
node --experimental-strip-types --test tests/instaboxBulkLifecycle.test.mjs
```

Backend tests:
```sh
cd backend
mvn -Dtest=InstaboxBulkPolicyTest,InstaboxBulkMachineServiceTest test
```
