# Instabox Manager — durable provider job engine

## Getting started

This installer is an incremental upgrade for the existing Instabox bulk
lifecycle release (including the ten-worker update). It uses the existing typed
provider machine-detail request, preservation of live vault settings, and
bounded provider HTTP timeouts. The existing bulk UI and limits are unchanged.

After restarting the backend, open **Instabox → Job Manager**. Both the job and
every machine are disabled by default. Select one or more VMs and enable them
individually or in bulk, then set and save the job policy. The initial duration
is **7 hours 50 minutes**, and the default suspend-to-resume delay is **5
minutes**. Run time is configurable from one minute to seven days; resume delay from one second to seven days. Enter 0h 0m 1s for the shortest delay. The job name is editable and does not change its stable registered identifier. Saving an
enabled policy may immediately suspend an opted-in VM whose run has already
reached the configured threshold. Start with a non-critical machine.

The scheduler uses the provider's actual `runStartedAt`, not application startup
or a fabricated timestamp. It checks the live state before each operation and
only resumes a VM after this job's suspension was accepted and confirmed.
The pause is measured from observed suspend confirmation. The actual resume
time is the later of that timestamp plus the configured delay and the provider's
live cooldown end. Provider limits, minimum leases, errors, and cooldowns are
not overridden. A resume does not count until the provider reports running
and does not indicate the runtime is unready. A run timestamp already cycled is
not cycled again until the provider supplies a newer run start. Externally
stopped or suspended VMs are never adopted and resumed automatically.

The backend must stay running for scheduled work to execute; browser/React
need not stay open. Suspended, sleeping, or stopped hosts cannot run a job.
Timing is best effort, not hard realtime. When many VMs are due, the provider
worker processes them sequentially in bounded batches; API latency and rate
limits can delay actions. If the host was offline, overdue VMs are rechecked
against the actual provider state when the application starts.

**Disabling** the policy stops new scheduled requests; disabling a VM affects
that VM only. A request already sent to the provider cannot be revoked,
and disabling does not automatically resume a suspended VM. Persisted accepted
operations are reconciled on re-enable. Inspect/restore important workloads
before turning automation off. **Needs review** indicates uncertainty, not a
confirmed failure. Check the provider before resetting review. Reset clears
ownership of the old cycle, does not issue a lifecycle command, and avoids
replaying that same runtime. A new provider run start is required after a
previously attempted/managed cycle.

## Architecture

Backend package `jobs` is provider-independent:

- `ProviderJobProcessor` is the extension interface. Register another Spring
  bean with provider, job key, default configuration and bounded `run(Context)`
  implementation. The engine recognizes any number of registered providers and
  jobs. One worker handles the enabled job keys for a provider.
- `ProviderJobEngine` starts a Java virtual thread for a provider only when at
  least one registered job is enabled; it parks until due work or a heartbeat.
  A shared reconciliation tick (30 seconds) discovers enabled jobs and
  recovers expired leases. With all jobs for that provider disabled, the worker
  exits after an in-flight request settles, releasing its job leases.
- `ProviderJobStore` persists each configuration and lease, renews ownership,
  fences changed configuration revisions, and records a logical worker name,
  heartbeat, expiry, status, last run, processed count and run count. Job rows
  are unique by (provider, job key); enabled and total job counts are derived
  from these rows rather than using a redundant counter that can drift.
- Multi-instance schedulers use row-locked, expiring job leases (180 seconds).
  Competing replicas may have a parked provider worker, but only the lease
  claimant executes a particular job. Renewals fence stale configuration
  before each VM and before mutation. Worker thread objects are never stored
  in the database. There is no virtual thread per VM and no SSH/SFTP session.
- The Instabox cycle processor extends this interface. It fetches a bounded
  due batch, refreshes provider state on demand, computes the policy, commits a
  per-VM intent with a stable idempotency key before submitting a single
  lifecycle request, then saves provider acceptance separately. A restart
  between intent and acknowledgement is explicitly marked for review rather
  than blindly retried. Accepted transitions are verified on later ticks.
  Idle running VMs are checked at their scheduled due time. Non-running
  opted-in VMs are checked every five minutes; active transitions normally every 15
  seconds (a short suspend-to-resume delay starts verification earlier, with bounded backoff), with bounded read-error backoff and Retry-After handling. No
  provider checks run when the job is disabled or a machine is opted out.
- Interactive/manual and scheduled lifecycle requests share a same-JVM
  machine reservation. Job leases prevent scheduled duplicates across replicas,
  but do not constitute a distributed lock over manual actions issued through
  multiple replicas or external clients. Provider state/operation ID checks
  and conservative review behavior address observed interference.

Frontend module `features/instabox/manager` has a typed service, generic
job catalog/configuration editor, trace dialog and filtered/paginated machine list.
To add another job, register a `ProviderJobProcessor` Spring bean with a unique
provider and key, a `definition()` declaring its public fields, defaults,
`validateConfig()` for validation and normalization, and `run(Context)`.
Use `effectiveConfig()` for backwards-compatible stored values and
`configurationChanged()` for target rescheduling when necessary. All
registered Instabox jobs appear automatically in the same UI. The generic
editor supports text, integers, booleans, and durations. For a custom
target/trace view declare a target panel identifier and add the corresponding
separate panel to the Manager page. Only declare public non-secret fields;
credentials remain server-side. Only the page polls job status, while enabled/
stopping; polling reads local inventory and never triggers provider operations.

## V2 compatibility and timing

This update uses the existing tables; no schema migration is required.
Legacy stored `resumeDelayMinutes` is read and converted to seconds without
changing the effective delay. A successful configuration save stores the
canonical `resumeDelaySeconds` and `displayName`. Existing job enabled flags,
per-VM tracking and opt-in state are kept. A delay of one second is the earliest
eligible resume attempt after confirmed suspension, not a real-time guarantee.
The provider cooldown, live state checks, locks, network time, and other due
jobs may extend the wait. For rollback to V1, disable automation first, restore
a whole-minute delay via the legacy API after rollback and inspect pending VMs;
V1 cannot express one-second delays and does not interpret canonical seconds.

## Schema

Two new JPA entities map to PostgreSQL tables, using the project's normal
Hibernate `ddl-auto:update` setup:

- `provider_jobs`: one row per provider + job key, durable configuration JSON,
  enable/disable, config version, lease/thread identity, heartbeat, timestamps,
  status, errors, and counters. Instabox's default key is
  `instabox:auto-cycle`.
- `instabox_vm_cycles`: primary key `machine_id`, one row per known VM, versioned
  updates, opt-in, observed runtime state, desired state, run starts,
  provider revision and operation IDs, latest cooldown/current cooldown,
  scheduled suspend/resume, confirmed suspend/resume dates, latest requested
  and accepted timestamps, last failure and counters. A removed VM is
  disabled, not processed; its last trace is retained. Rows for new inventory
  are initialized on startup, Manager reads, or scheduled discovery. This is a
  latest-state trace, not an unbounded event log; prior operation events are
  recorded in normal backend application logs. No organization API key is
  stored in either table or returned to the browser.

The optional `docs/instabox-manager-schema.sql` is for deployments with schema
creation disabled. Run it only against the intended application database
before starting the upgraded backend. The default existing Hibernate setup
creates both tables on restart. Back up your database before production schema
changes. Installer rollback changes source/static assets only; it does not
delete tables, trace data, or undo provider operations. Disable the job and
inspect all pending VMs before rolling back a running installation.

## Protected API

Existing login, CSRF and `instabox:manage` API-key scope apply; Swagger uses the
existing authentication configuration. All mutations are explicit POST/PUT.

- GET `/api/v1/instabox/manager`: local policy, jobs and latest per-machine trace.
- PUT `/api/v1/instabox/manager/jobs/auto-cycle/configuration`:
  `{"enabled":true,"configRevision":0,"config":{"displayName":"VM lifecycle","runMinutes":470,"resumeDelaySeconds":1}}`.
  Use the current revision from GET. Other registered job keys use the same endpoint.
- Legacy PUT `/api/v1/instabox/manager/policy` (accepts either seconds or minutes):
  `{"enabled":true,"runMinutes":470,"resumeDelayMinutes":5,"configRevision":0}`
  (use the current revision returned by GET).
- PUT `/api/v1/instabox/manager/machines`:
  `{"enabled":true,"machineIds":["m_..."]}` (up to 500 existing VM IDs).
- POST `/api/v1/instabox/manager/machines/{machineId}/reset-review`:
  clear REVIEW after manual inspection. No provider operation is sent.

## Verification

Use the Python installer with `--verify --build` (JDK 25+, Maven, Node 22.13+
and your existing frontend dependencies). For Vite development use
`--verify` and restart backend/frontend. The installer runs the specific
policy, processor, job lease and virtual thread tests and pure frontend tests;
`--build` additionally runs the TypeScript/Vite build. No tests access a
live provider. Smoke-test one non-critical VM, inspect timestamps, then add
additional VMs. Keep the web application backend online for the jobs.
