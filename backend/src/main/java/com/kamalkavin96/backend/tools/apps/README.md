# Tools / My Apps

A local, database-backed catalog for self-hosted applications. Entries do not
create or delete cloud provider infrastructure. Provider/account/resource/region
are local descriptive references; no provider credentials or foreign keys to
provider-specific entities are used. The main dashboard displays pinned apps
separately from cloud inventory totals.

## Install and deploy
- The installer adds Java sources under the existing backend base package and
  frontend sources under `features/tools`. No new Maven or npm dependency.
- Restart the backend and rebuild the React application. Existing Hibernate
  schema-update deployments create the two new tables. If your deployment
  manages schemas explicitly, review and apply `schema-postgresql.sql` in the
  existing PostgreSQL database through your migration process before startup.
  The installer itself does not connect to or modify your database.
- Use the same authentication and trusted deployment boundary as the existing
  Cloud Manager. Do not expose an unauthenticated management API publicly.
  URLs and metadata are stored in the database; do not embed passwords, API
  tokens, or sensitive query parameters in any URL.

## Optional HTTP health checks
The application catalog and external monitoring link work without any backend
configuration. Scheduled checks are disabled per app until explicitly enabled.
Only *exact* read-only URLs specified by the backend operator are permitted:

```bash
export TOOLS_HEALTH_ALLOWED_URLS='https://app.example.com/health,https://status.example.com/health'
```

Equivalent Spring property: `tools.health.allowed-urls`. Restart the backend
after changes. For a private-network target, approve only the specific endpoint
that the backend is authorized to reach. No wildcard hosts or arbitrary paths.
Use a trusted DNS/egress configuration; an allowlisted name is not a substitute
for network-level restrictions. No authentication headers, cookies, redirect
following, or remote response body retention. Choose a read-only GET endpoint.
All checks use HTTP response headers, with a 5s connect/10s request timeout.
2xx = UP, 3xx/401/403 = DEGRADED, other HTTP errors or network failure = DOWN.
These represent the HTTP check result, not VM state or time-weighted uptime.

Intervals of 1, 5, 15, 30 and 60 minutes are supported. A database row lock
and 60-second lease prevent overlapping claims, and the backend runs up to
four concurrent checks. A scheduled job dispatches due apps every 15 seconds;
no SSH or provider-specific polling is initiated. A manual check is async.
14-day history is automatically pruned. Changing the health URL starts a new
series; old observations remain until expiry. Disabled/blocked/stale states are
displayed separately; last-known UP/DOWN is not a continuous guarantee.
History charts use actual recorded observations; no simulated data.

## API (existing /api/v1 prefix)
- GET /tools/apps?search=&provider=&pinned=&status=&sort=&page=&size=
- GET /tools/apps/summary
- POST /tools/apps
- GET, PUT, DELETE /tools/apps/{id} (update/delete require current revision)
- PATCH /tools/apps/{id}/pin
- POST /tools/apps/{id}/check (202 Accepted)
- GET /tools/apps/{id}/checks?hours=24&page=0&size=50

## Extend Tools
Add a sibling feature under backend/tools and frontend/features/tools; register
its list/detail routes and navigation in tools/navigation.ts and tools/routes.tsx.
The Tools navigation group is marked as a workspace, not a cloud provider.
Do not add local catalog entries to cross-provider inventory totals.

External dashboards are opened in a new tab by default. The optional sandboxed
embedded view does not bypass X-Frame-Options, CSP, mixed-content restrictions or
third-party login policies.
