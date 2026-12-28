# Infrastructure Manager — V3 production security

## Scope and design

The existing React/TypeScript application and Spring Boot Java 25 backend are preserved.
The new backend classes live under `com.kamalkavin96.backend.security`, grouped by
config, controller, service, repository, DTO, and WebSocket transport. Frontend
auth is under `src/features/auth`; API key settings are in `features/settings`.
Existing provider modules and provider database mappings are not migrated.

- Google OpenID Connect authorization-code login with PKCE, state, nonce,
  signed ID token verification and verified email. Only APP_ALLOWED_EMAIL can
  authenticate; the first successful verified login binds the immutable Google
  subject in the singleton database row. You can additionally configure APP_ALLOWED_GOOGLE_SUB.
- Server-side PostgreSQL-backed Spring Session; HttpOnly IM_SESSION cookie,
  SameSite=Lax, Secure by default; session fixation protection and POST logout.
  No JWT, Google access token, or Google client secret is placed in browser storage.
  The Google ID token is retained in server-side session state only.
- Browser writes require Spring Security CSRF protection; the non-authentication
  XSRF-TOKEN cookie is read for the X-XSRF-TOKEN header. Do not turn off CSRF.
- Anonymous users can fetch only the frontend shell/static assets and the two OAuth
  endpoints; the shell cannot fetch protected data and React gates every app route.
  All remaining endpoints are denied unless authorized. Error/async internal dispatch
  is allowed for already-dispatched requests. The existing Render POST webhook
  remains exclusively authenticated by its signature, timestamp and replay checks;
  it stays disabled by default.
- API keys authenticate only explicitly scoped REST resources. The default inventory:read
  scope permits GET/HEAD for /api/v1/instabox/organizations, /api/v1/cloudflare/zones,
  /api/v1/huggingface/spaces and /api/v1/tailscale/devices. Other reads, write
  methods, and unknown provider groups are denied. Provider management scopes are
  broad privileges for that provider (including credentials, destructive
  mutations, files or commands where supported); new endpoints within those
  namespaces inherit the scope. Never grant them to untrusted clients.
  Keys cannot manage keys or audit, open WebSockets, admin, Swagger or Actuator.
  Keys contain 256 random bits; store only SHA-256 hashes/prefixes. Raw value is
  shown once. Expiry: inventory-only up to 90 days, management up to 30 days.
  Revoked, expired, unknown-scope and unscoped keys fail authentication.
- The V3 migration explicitly revokes every older unscoped API key. Replace
  existing integration keys after migration; do not assign blanket management
  scopes. Existing users and sessions are retained subject to session lifetime.
- Fixed-window limits: in-process peer/global/OAuth (bounded maps), distributed
  PostgreSQL per-key/per-owner limits. 429 includes Retry-After. Valid credential
  calls consume the quota even if their scopes deny the action. Security storage failures in credential validation, quota or audit filters
  fail closed (503); underlying session middleware may return a generic 5xx. Quotas count HTTP requests, not WebSocket messages,
  bandwidth, stream duration or provider cost. Apply edge limits separately.
- PostgreSQL request-level security audit records login starts/results, logout,
  key creation/revocation, signed webhook and authenticated non-shell HTTP
  operations (including rejected scopes). Status, actor/key UUID, template route,
  target key UUID and duration are stored. Anonymous denials are sampled (60/min
  per instance); routine session probes, audit-page reads, and each throttled
  request are not persisted. STARTED means completion not confirmed; async
  status means the request was accepted, not that a background job finished.
  No raw key, cookie, OAuth code, query string, request body or provider result
  is stored in this audit table. Other preexisting provider/application logs
  are not part of this guarantee. Audit events are mutable database records,
  not a tamper-proof ledger; export externally for stronger compliance.
  Default retention: 90 days, batched cleanup. Restrict database and backup access.
- WebSocket handshake requires a valid owner session and the exact app origin.
  The guard closes sockets on local logout and rechecks persisted sessions every
  five seconds (subject to scheduler / database availability). API requests and
  long-running operations already accepted may finish; logout/revocation cannot
  undo completed or in-flight infrastructure actions.
- Spring Boot Admin's unauthenticated self-registration is disabled to avoid an
  authentication bypass. The admin console is disabled in production; only health/info are exposed
  and both require the owner session. Configure separately authenticated private
  monitoring if needed. HTTP exchange recording and heapdump exposure are disabled because
  they can capture credentials. Existing external monitoring sites, reverse-proxy
  routes, and external terminal iframe services need their own authentication;
  they are not controlled by this application.

## Step 1 — Google Cloud Console

1. Visit https://console.cloud.google.com/auth/clients and select/create a project.
2. Set up Google Auth Platform branding and audience. If the app is in testing
   mode, add your exact allowed Google account as a test user.
3. Create an OAuth Client ID with application type **Web application**.
4. Under Authorized redirect URIs, add the exact callback:
   - Local integrated backend: `http://localhost:8080/login/oauth2/code/google`
   - Production example: `https://manager.example.com/login/oauth2/code/google`
5. Copy the client ID and client secret into the backend environment/secret manager.
   No frontend Google client ID is required for this server redirect flow.

Official OAuth/OIDC setup: https://developers.google.com/identity/openid-connect/openid-connect

## Step 2 — Backend environment

Keep existing POSTGRES_* and provider encryption variables unchanged. The new
required values are GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and APP_ALLOWED_EMAIL.
Do not put real secrets in git, npm/Vite variables, or the Python installer.

Mac local example (zsh/bash; substitute your values; load secret using your usual
secret manager rather than saving it in shell history):

```bash
export GOOGLE_CLIENT_ID='YOUR_CLIENT_ID.apps.googleusercontent.com'
export GOOGLE_CLIENT_SECRET='YOUR_GOOGLE_CLIENT_SECRET'
export APP_ALLOWED_EMAIL='your-account@gmail.com'
export APP_PUBLIC_ORIGIN='http://localhost:8080'
export APP_COOKIE_SECURE=false
export APP_SESSION_TIMEOUT=30m
```

Production:
- SPRING_PROFILES_ACTIVE=prod is required. The profile sets fail-closed production
  defaults; public HTTPS origins also enable CSP/HTTPS callback validation.
- APP_PUBLIC_ORIGIN=https://your-exact-host (no path).
- APP_COOKIE_SECURE=true. Production profile forces secure HttpOnly cookies.
  Serve the app over HTTPS and WSS only, with HTTP redirected at the edge.
- APP_BIND_ADDRESS=127.0.0.1 (default), so port 8080 is private. If the
  backend is in a container, bind 0.0.0.0 only on an isolated internal
  network, never publish its port directly.
- APP_SESSION_TIMEOUT=10m in prod (idle); APP_ABSOLUTE_SESSION_SECONDS=28800
  (8-hour hard lifetime including WebSocket rechecks).
- APP_MAX_UPLOAD_SIZE=100MB and APP_MAX_REQUEST_SIZE=105MB in prod.
  Increase deliberately only with corresponding edge/body/disk constraints.
- Spring Security defaults include anti-framing, MIME-sniffing protection and
  no-store; V3 adds enforced CSP, HSTS, no-referrer and Permissions-Policy.
  Monaco is bundled locally and loaded only when an editor opens to avoid CDN
  script dependencies and keep the login path light. External iframe
  tools have independent security boundaries (HTTPS-only frame sources). Verify
  CSP compatibility in staging, especially Monaco, downloads and any embeds.
  Never relax script-src to unsafe-inline or unsafe-eval to fix a conflict.
- The default Spring Boot error endpoint omits exception, stacktrace, binding
  errors and messages. Provider-specific controllers may still return their
  own business diagnostics; review these before extending service permissions.
- APP_GOOGLE_REDIRECT_URI defaults to APP_PUBLIC_ORIGIN/login/oauth2/code/google;
  set only if the backend OAuth callback is on a different origin in local development.
- APP_ALLOWED_GOOGLE_SUB is optional; set the known immutable Google subject if
  available. Once bound, changing the email config alone cannot switch to a
  different Google subject. Changing ownership requires an intentional database
  administrative procedure, revoking the previous keys and sessions.
- APP_AUTH_SCHEMA_INIT=never in prod (always in local development). Apply both
  security SQL scripts before deployment, once, from a migration role.
- APP_FORWARD_HEADERS_STRATEGY=none by default; the pre-auth peer limit then
  counts the actual network peer (often the proxy), not untrusted client headers.
  For per-client limits behind an isolated reverse proxy use
  APP_FORWARD_HEADERS_STRATEGY=native (with reviewed Tomcat proxy trust configuration)
  or framework only with APP_TRUST_PROXY=true. The proxy MUST discard any
  client-provided Forwarded/X-Forwarded-* and set its own verified headers.
  Never enable this while direct access to backend is possible.
- Rate configuration (requests/minute): APP_RATE_GLOBAL=6000 per instance,
  APP_RATE_PEER=600 per network peer per instance, APP_RATE_OAUTH=20 per peer
  per instance, APP_RATE_KEY=120 per credential across instances,
  APP_RATE_OWNER=600 per owner across instances. Fixed-window limits can burst
  at a minute boundary. Shell assets and CORS preflight are handled separately
  and are not covered by the app limiter. Edge WAF/rate limits remain required.
- APP_MAX_WEBSOCKETS=32 is per backend process; idle/absolute session and origin
  checks still apply. APP_AUDIT_RETENTION_DAYS=90 (7–365 supported).
- Use the same database and application configuration across backend replicas.
  Sessions are shared; no sticky sessions are needed for session lookup.
  Keep application and database clocks synchronized.
- Use a reverse-proxy request rate limit for OAuth and unauthorized API requests.
  Do not log Cookie, X-API-Key, Authorization, X-XSRF-TOKEN or OAuth callback query strings.

The backend intentionally fails startup if required Google/account configuration
is missing. Configure all original project environment variables too.

### PostgreSQL

Run a backup first, using your existing backup process. Apply these additive migrations in order:
`src/main/resources/db/security/001__auth_schema.sql` and
`src/main/resources/db/security/002__production_security.sql`.
Stop old backend instances before applying 002; do not run mixed V2/V3 instances
because V2 does not know scope restrictions. The migration revokes old unscoped
keys, and source rollback does not roll back that database change.

Tables: `security.users`, `security.api_keys`, `security.spring_session`,
`security.spring_session_attributes`, `security.api_key_scopes`,
`security.rate_limit_windows` and `security.audit_events`. The one-row users constraint and unique key
hash protect invariants. The PostgreSQL runtime role must have usage and read/write
permissions on the schema/tables. If APP_AUTH_SCHEMA_INIT=always, it also needs
permission for the initial schema/table creation. For production use a privileged
deployment role to apply the SQL once and a least-privilege app runtime role, then
set APP_AUTH_SCHEMA_INIT=never. Existing provider tables are untouched. Flyway is
not enabled globally because the uploaded project has no existing Flyway baseline.
This migration uses the existing db/<module>/ SQL layout.

Example, using an already configured PostgreSQL connection:
```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 --single-transaction \
  -f src/main/resources/db/security/001__auth_schema.sql \
  -f src/main/resources/db/security/002__production_security.sql
```
Do not run a destructive reset to switch the permitted account. Back up and
explicitly plan the retirement of the existing identity, keys and sessions.

## Step 3 — Build/start

The installer can build the frontend into a temporary directory, then install its
actual Vite output into backend/src/main/resources/static (new index.html and
assets). It retains unrelated/older static files and backs up overwritten files.
The frontend root must be the full project, including its existing tsconfig,
Vite config, index.html, and lockfile if used, not only the supplied src archive.

If no --build was requested, build and deploy the frontend through your existing
workflow before starting the secured backend. Use the existing Vite root asset
base (the uploaded built index references /assets/...), and the current React
Router /app basename. Do not publish a stale frontend bundle.

For integrated local development:
```bash
cd /path/to/backend
./mvnw spring-boot:run   # or: mvn spring-boot:run
```
Open http://localhost:8080/app/ in the browser.

For separate Vite development, use the same hostname on both ports (localhost).
Backend environment:
```bash
export APP_PUBLIC_ORIGIN=http://localhost:5173
export APP_GOOGLE_REDIRECT_URI=http://localhost:8080/login/oauth2/code/google
export APP_COOKIE_SECURE=false
```
Frontend env (or your existing .env.local):
```bash
VITE_API_BASE_URL=http://localhost:8080/api/v1
VITE_WS_BASE_URL=http://localhost:8080
```
Open http://localhost:5173/app/. The Google console redirect URI remains
http://localhost:8080/login/oauth2/code/google. Production should use one origin
(or a reverse proxy with /api, /ws, /oauth2 and /login/oauth2 routes sent to the
backend); cross-site third-party cookies are not supported.

## Step 4 — Create and use an API key

After login, open **Settings > API keys**, enter a name, choose scopes and
expiry, create, and save the secret immediately in your service's secret manager.
The list shows prefix, scopes, expiry, usage and revocation status. Visit
**Settings > Security audit** for recent activity. Create one key per service.
Rotate by creating a replacement, updating the service, then revoking the old key.

```bash
# Set API_KEY using your secret manager.
curl -i 'http://localhost:8080/api/v1/instabox/organizations' \
  -H "X-API-Key: $API_KEY"
```

Use HTTPS for non-local applications. Never add the key to a URL or ordinary
frontend JavaScript. Use separate API-key credentials for integrations. Existing
provider-specific headers (e.g., X-Oracle-Workspace and X-Atlas-Export-Key) and
any existing validation still apply. The API key grants only the selected provider scopes,
not a bypass of provider-specific constraints.

## Version 2 frontend build fixes

The v2 installer also fixes the 11 reported TypeScript compile diagnostics:
declare DashboardInventory in the shared RTK Query API instead of extending
its type only in the dashboard module; explicitly map WARNING/CRITICAL to
the existing WARN/FATAL colours; replace TypeScript constructor parameter
properties in both DockerLogBuffer classes and WorkspaceHttpError with
explicit readonly members. TypeScript strict checking and erasableSyntaxOnly
remain enabled. The v2 installer accepts the originally uploaded snapshot
or the exact v1-installed source files; unrelated local edits still cause
a preflight conflict instead of being overwritten.

## Acceptance checks

Use a real locally running backend and PostgreSQL. The installer was prepared
from the supplied snapshot; a full build/Google end-to-end login cannot be run
in the authoring environment because the full frontend project, JDK 25, Maven,
dependency cache, database, and Google credentials are unavailable.

Targeted tests:
```bash
./mvnw -Dtest=ApiKeyServiceTest,GoogleOwnerServiceTest,SecurityFilterChainTest,FixedWindowLimiterTest test
# or mvn -Dtest=ApiKeyServiceTest,GoogleOwnerServiceTest,SecurityFilterChainTest,FixedWindowLimiterTest test
```

1. In a private browser, open /app/instabox/machines. The logo/session-check screen
   should show transiently, then the login page; no dashboard requests should start.
2. Sign in with a different Google identity; it must fail. Sign in with the allowed
   identity; the requested app route should reopen. Refresh both a deep link and
   the dashboard: no login-page flash while the session is being checked.
3. Stop the API server and reload: the session-check error should offer Retry,
   not falsely imply the user logged out.
4. Without a cookie or key, requests to /api/v1/instabox/ssh-library,
   /api/v1/auth/session, /actuator/health and /ws/machines/.../terminal must fail.
   Only the SPA shell/static resources, OAuth endpoints and individually signed
   webhook receiver are reachable without a session.
5. While logged in, confirm GETs and mutations (including multipart uploads),
   downloads, SSE, and all four WebSocket routes work. Missing/invalid CSRF
   on a cookie-authenticated mutation must be rejected.
6. Create an inventory:read key. GET /api/v1/instabox/organizations with
   X-API-Key and no cookie; verify it succeeds with provider configuration.
   POST to that route and GET /api/v1/instabox/ssh-library must return 403.
   A key scoped only to instabox:manage must receive 403 at Cloudflare routes.
   Unknown, expired, revoked and legacy unscoped keys must receive 401.
   Valid keys cannot fetch /api/v1/auth/session, /api/v1/auth/audit or /actuator/health.
   Run a staging test with APP_RATE_KEY=3 and a fresh key: fourth request in
   the same minute must return 429 with Retry-After. Reset configuration and
   create replacement keys for production. Verify audit login, key creation,
   denied scope and revocation rows contain no credential values.
7. Log out from the sidebar; cookie-authenticated requests fail, existing
   WebSocket sessions close, other same-origin tabs reload, and in-memory caches
   are gone. Refresh; the login page should be shown. A previous API key remains
   valid until revocation/expiry, by design.
8. Restart backend, then reload before session expiry to check JDBC persistence.
9. Test backend and frontend builds in your full local projects; check provider
   regressions and the protection of any routes served by outside proxies.


## Public deployment gate (V3)

The app controls cloud accounts, files, SSH and credentials. Do not treat V3
as a certificate of security or publish before validating the complete build.
Prefer private network access or a Cloudflare Tunnel + Cloudflare Access
policy allowing only the same owner account, with service-token policies
for approved machine integrations. Tunnel alone does not add identity access
control. Keep inbound 8080 and 5432 closed; avoid public database ports. Use
HTTPS, WAF, bot/DDoS protection, per-client OAuth/API limits, request body
limits, sensible upload and connection timeouts, and explicit WebSocket upgrade
support. Disable caching for /api, /ws, OAuth callback and session routes; cache
only fingerprinted public static assets. Never log callback query strings or
credential headers. Enable alerting on unusual 401/403/429, key changes, audit
storage failures and high DB utilization. Do not put OAuth/provider secrets
in Vite environment variables, git or shell history. Use a secret manager,
least-privilege provider credentials, encrypted backups and restricted egress.
Review all existing provider-specific credential storage, logging, SSRF, file
access and terminal features; V3 does not rewrite those modules.

Example deployment environment (other required original variables remain):
```bash
export SPRING_PROFILES_ACTIVE=prod
export APP_PUBLIC_ORIGIN=https://manager.example.com
export APP_GOOGLE_REDIRECT_URI=https://manager.example.com/login/oauth2/code/google
export APP_COOKIE_SECURE=true
export APP_AUTH_SCHEMA_INIT=never
export APP_BIND_ADDRESS=127.0.0.1
export APP_FORWARD_HEADERS_STRATEGY=none
```
The Google redirect URI must match exactly. Build the production frontend
without localhost VITE_API_BASE_URL or VITE_WS_BASE_URL overrides.
Do not expose Vite's development server publicly; serve the compiled frontend
from the same origin as the backend. Keep provider schema migrations separately
managed. Existing provider Hibernate ddl-auto remains update for compatibility;
after verifying provider schemas and creating migrations, consider
SPRING_JPA_HIBERNATE_DDL_AUTO=validate and a runtime role with no DDL privileges.

Test unauthenticated/public routes, owner and wrong Google login, reload,
CSRF, CORS, scoped API keys, rate limits, database failure, two replicas if
applicable, expired/absolutely aged sessions, WebSocket connection cap, audit
retention, OAuth callbacks, all upload/download/editor features, provider
integrations, and proxied HTTPS headers. On production origin verify CSP, HSTS,
Permissions-Policy, secure/HttpOnly/SameSite cookie flags, no sensitive error
output, no direct origin access and no cache of API results. Monitor staging
under realistic dashboard polling and file activity before rollout.

Sources for deployment guidance:
https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html
https://docs.spring.io/spring-boot/how-to/data-initialization.html
https://developers.cloudflare.com/tunnel/


## V3.1 Monaco/Vite compatibility fix

Monaco Editor 0.58 exposes ESM worker modules using its package exports map.
V3.1 uses those exported subpaths for the editor, JSON, CSS, HTML and TypeScript
workers, preserving local bundling, lazy loading and the production CSP.

Run the V3.1 installer directly on the original, V1, V2 or exact V3 project
snapshot. The previous failed V3 install may have restored V2 (or another
original baseline); V3.1 supports those restored files. A pre-build Node
resolution check validates all five worker subpaths against your installed
Monaco package before Vite runs. Large chunk warnings from Monaco are not
build errors; editor assets remain lazily loaded. The full local frontend build
and a runtime editor smoke test are still required before public hosting.

## V3.2 — Google-protected Swagger and scoped API key authorization

This is a backend-only upgrade from V3.1; no new database migration or key
rotation is required for already-scoped V3/V3.1 keys. The previous V3 migration
requirements still apply for older projects.

### Local Swagger UI

Open http://localhost:8080/swagger-ui.html (the backend's port even when the
React dev server runs on 5173). Without the owner session, this HTML page
redirects to the existing Google OAuth login. On success, the application
returns to the fixed Swagger UI page instead of the React login screen.
The other Swagger resources and JSON/YAML API descriptions require the
authorized owner session; anonymous requests receive 401 rather than an OAuth
redirect. API keys never grant access to the documentation itself.

1. Sign in with the allowed Google account.
2. Create a scoped service key under React Settings → API keys.
3. Open Swagger, click Authorize, and enter the full raw key under
   ApiKeyAuth (apiKey). This adds the X-API-Key HTTP header.
4. Do not enter an OAuth credential, Google client secret or session-cookie
   value in Swagger. OwnerSession merely describes the HttpOnly browser
   session established by Google login. Swagger uses the same-origin browser
   cookie automatically, and its built-in CSRF integration sends the existing
   XSRF-TOKEN value in X-XSRF-TOKEN for browser-authenticated requests.
5. Pick a documented operation. Its description lists the API-key scopes
   accepted by the actual V3 scope policy. Browser-only endpoints are marked
   owner session only; key management remains inaccessible with API keys.
6. Use Try it out → Execute. A supplied key always wins over the cookie,
   so the key's permission scope applies, even though the owner is signed in.
   Without a key, the owner's browser session can authorize the operation.
   Invalid/revoked/expired keys receive 401; insufficient scopes receive 403;
   quota excess receives 429. Use Logout in Swagger's Authorize dialog to
   clear the entered key, and the existing React logout to end the Google session.
7. Do not share screenshots or generated curl commands containing your key,
   CSRF token, provider credentials, or sensitive response payloads.

The OpenAPI scheme is declared as type apiKey, location header, name
X-API-Key. Alternative owner-session requirements are separately declared.
The x-api-key-scopes operation extension mirrors the existing runtime scope
rules; it is informative, not an authorization mechanism. Only /api/** is
documented, and the separately signed provider webhook is excluded. Swagger
uses the current backend origin, has external validation and URL configuration
overrides disabled, and does not persist keys across reloads.

### Production

Swagger and API docs are enabled by default in local development, disabled in
the prod profile. Enable deliberately only where API documentation is needed:

    export APP_SWAGGER_ENABLED=true

Restart the backend, then open https://your-domain/swagger-ui.html. Google
login, owner authorization, scoped API keys, audit, quotas, CSP, and CSRF all
remain in effect. Never expose docs anonymously or put API keys in URLs. To
disable, set APP_SWAGGER_ENABLED=false and restart. Direct API calls still work.

### Direct machine-to-machine request

Swagger is optional; the same scoped key can authenticate a service directly.
Use a secret manager/environment variable rather than a hardcoded key:

    curl -i 'http://localhost:8080/api/v1/instabox/organizations' \
      -H "X-API-Key: $API_KEY"

Use HTTPS outside localhost. No owner cookie or Google token is required for
the scoped service request. If using a Cloudflare Access policy, configure its
separate machine service credentials as appropriate.

### V3.2 acceptance checks

- Anonymous Swagger HTML redirects to Google; JSON/YAML specs and assets return
  401. A valid API key alone cannot access docs (403).
- On authorized Google callback, the browser returns to Swagger. Expired
  sessions require fresh login on Swagger navigation.
- Confirm the Authorize button includes ApiKeyAuth and sends X-API-Key in
  the request. Do not populate OwnerSession manually.
- Create an inventory:read key: GET /api/v1/instabox/organizations succeeds
  with a configured provider; a write to the same area and a different
  provider's management endpoint are denied.
- Check that /api/v1/auth/** remains owner-only, incorrect keys are denied
  even with a Google session, and CSRF remains required for browser mutations.
- Set APP_SWAGGER_ENABLED=false: documentation becomes inaccessible, ordinary
  application API authentication is unchanged.
- Use the installer with --verify to compile and run existing V3 tests plus
  SwaggerSecurityConfigTest, SwaggerLoginNavigationTest, and
  SwaggerDisabledSecurityFilterChainTest. Test the actual UI in a browser
  with the full backend dependencies and real configured Google credentials.
