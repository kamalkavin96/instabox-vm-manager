# Infrastructure Manager — Authentication and API keys

## Scope and design

The existing React/TypeScript application and Spring Boot Java 25 backend are preserved.
The new backend classes live under `com.kamalkavin96.backend.security`, grouped by
config, controller, service, repository, DTO, and WebSocket transport. Frontend
auth is under `src/features/auth`; API key settings are in `features/settings`.
Existing provider modules and database mappings are not migrated.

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
- API keys authenticate REST requests under /api/** except /api/v1/auth/**; they
  cannot open WebSockets, the admin console, Swagger or Actuator. Each is a
  full-admin service credential, not a read-only token. Keys contain 256 random bits,
  only SHA-256 digests/prefixes are stored, and the raw value is returned only at
  creation. Expiry is mandatory (1–365 days). Revoked/expired keys fail authentication.
- WebSocket handshake requires a valid owner session and the exact app origin.
  The guard closes sockets on local logout and rechecks persisted sessions every
  five seconds (subject to scheduler / database availability). API requests and
  long-running operations already accepted may finish; logout/revocation cannot
  undo completed or in-flight infrastructure actions.
- Spring Boot Admin's unauthenticated self-registration is disabled to avoid an
  authentication bypass. The console and Actuator still require Google login.
  Configure a separately authenticated monitoring service if you need automatic
  registration. HTTP exchange recording and heapdump exposure are disabled because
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
- APP_PUBLIC_ORIGIN=https://your-exact-host (no path).
- APP_COOKIE_SECURE=true (default). Serve application over HTTPS and WSS.
- APP_SESSION_TIMEOUT=30m (default; an idle HTTP session expires).
- APP_GOOGLE_REDIRECT_URI defaults to APP_PUBLIC_ORIGIN/login/oauth2/code/google;
  set only if the backend OAuth callback is on a different origin in local development.
- APP_ALLOWED_GOOGLE_SUB is optional; set the known immutable Google subject if
  available. Once bound, changing the email config alone cannot switch to a
  different Google subject. Changing ownership requires an intentional database
  administrative procedure, revoking the previous keys and sessions.
- APP_AUTH_SCHEMA_INIT=always by default; for production apply the schema once and
  use never, especially when running multiple replicas.
- APP_FORWARD_HEADERS_STRATEGY=framework only behind a trusted reverse proxy that
  strips untrusted Forwarded/X-Forwarded-* headers and supplies correct values.
- Use the same database and application configuration across backend replicas.
  Sessions are shared; no sticky sessions are needed for session lookup.
  Keep application and database clocks synchronized.
- Use a reverse-proxy request rate limit for OAuth and unauthorized API requests.
  Do not log Cookie, X-API-Key, Authorization, X-XSRF-TOKEN or OAuth callback query strings.

The backend intentionally fails startup if required Google/account configuration
is missing. Configure all original project environment variables too.

### PostgreSQL

Run a backup first, using your existing backup process. The new additive migration is:
`src/main/resources/db/security/001__auth_schema.sql`.

Tables: `security.users`, `security.api_keys`, `security.spring_session`, and
`security.spring_session_attributes`. The one-row users constraint and unique key
hash protect invariants. The PostgreSQL runtime role must have usage and read/write
permissions on the schema/tables. If APP_AUTH_SCHEMA_INIT=always, it also needs
permission for the initial schema/table creation. For production use a privileged
deployment role to apply the SQL once and a least-privilege app runtime role, then
set APP_AUTH_SCHEMA_INIT=never. Existing provider tables are untouched. Flyway is
not enabled globally because the uploaded project has no existing Flyway baseline.
This migration uses the existing db/<module>/ SQL layout.

Example, using an already configured PostgreSQL connection:
```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f src/main/resources/db/security/001__auth_schema.sql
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

After login, open **Settings > API keys**, enter a name and expiry, create, and
save the secret immediately in your service's secret manager. The list shows
only its prefix, expiry, usage and revocation status. Create one key per service.
Rotate by creating a replacement, updating the service, then revoking the old key.

```bash
# Set API_KEY using your secret manager.
curl -i 'http://localhost:8080/api/v1/instabox/ssh-library' \
  -H "X-API-Key: $API_KEY"
```

Use HTTPS for non-local applications. Never add the key to a URL or ordinary
frontend JavaScript. Use separate API-key credentials for integrations. Existing
provider-specific headers (e.g., X-Oracle-Workspace and X-Atlas-Export-Key) and
any existing validation still apply. The API key grants authentication only,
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
./mvnw -Dtest=ApiKeyServiceTest,GoogleOwnerServiceTest,SecurityFilterChainTest test
# or mvn -Dtest=ApiKeyServiceTest,GoogleOwnerServiceTest,SecurityFilterChainTest test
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
6. Create a key. Call a real REST endpoint using X-API-Key without a cookie.
   Confirm incorrect key, expired and revoked key return 401. A valid key must
   receive 403 at /api/v1/auth/session and /actuator/health. Key management
   is browser-session-only. Revoke the key and verify subsequent calls fail.
7. Log out from the sidebar; cookie-authenticated requests fail, existing
   WebSocket sessions close, other same-origin tabs reload, and in-memory caches
   are gone. Refresh; the login page should be shown. A previous API key remains
   valid until revocation/expiry, by design.
8. Restart backend, then reload before session expiry to check JDBC persistence.
9. Test backend and frontend builds in your full local projects; check provider
   regressions and the protection of any routes served by outside proxies.
