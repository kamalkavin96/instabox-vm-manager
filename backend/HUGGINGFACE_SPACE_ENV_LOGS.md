# Hugging Face Space Environment & Live Logs

## V2: compact tabs, row editing and persistent live logs

Apply this incremental installer after the original Environment & Live Logs feature (V1.0
or V1.1). It includes the V1.1 JSON scalar conversion fix. No database migrations or new
dependencies are required. The API key repository has an ID-based read-only credential
revalidation query; existing authentication filters and scope definitions are unchanged.

    cd "$HOME/development/python/instabox-vm-manager"
    python3 "$HOME/Downloads/huggingface_space_ui_live_logs_v2.py" --backend "$PWD/backend" --frontend "$PWD/frontend" --dry-run
    python3 "$HOME/Downloads/huggingface_space_ui_live_logs_v2.py" --backend "$PWD/backend" --frontend "$PWD/frontend" --verify --build

For Vite development on 5173, omit --build and restart Vite and the Spring Boot backend.
For production, build/publish and restart the backend. --verify runs Java tests (JDK 25 /
Maven) and Node 22.6+ frontend tests. The script supports rollback.

Feature-only installation for Infrastructure Manager with V3 production security (V3.2 recommended).
No new dependencies, database tables or database migrations; no changes to Google authentication,
API-key management endpoints, CORS, CSRF, security scope policy or request auditing. The log
relay periodically reuses the same allowlisted identity and provider-scope rules.

## Install on macOS

Download huggingface_space_env_logs_install.py to ~/Downloads. Stop the backend and frontend dev
servers before installation, and back up uncommitted source changes.

    cd "$HOME/development/python/instabox-vm-manager"
    python3 "$HOME/Downloads/huggingface_space_env_logs_install.py" --backend "$PWD/backend" --frontend "$PWD/frontend" --dry-run
    python3 "$HOME/Downloads/huggingface_space_env_logs_install.py" --backend "$PWD/backend" --frontend "$PWD/frontend" --verify --build

Use the actual repository path if different. The installer requires the existing V3+ API scope
policy and authenticated frontend transport. --verify requires JDK 25, Maven (or mvnw), and runs
the new Java unit tests and, when Node supports native TS stripping, frontend tests. --build uses
the existing npm dependencies, compiles TypeScript and Vite, stages output, and publishes the
built files to backend/src/main/resources/static. It checks existing Monaco worker exports
when the corresponding configuration is present. Source fingerprints prevent overwriting
local edits; a failed validation/build restores source and overwritten static assets. The
installer prints a private backup directory and exact rollback command. It does not undo
remote Hugging Face operations or npm/Maven dependency downloads. Never run it while a
production server is serving the static assets being changed; deploy a newly built artifact
and restart/redeploy after installation.

For Vite development use the existing V3.2 port 5173 backend-origin and authentication
configuration. Restart the development server and Spring Boot after applying.

## Usage

Open Hugging Face > Spaces > select a Space. Two new detail tabs:

* **Environment**: list variables and reveal non-secret values on demand. Secret names only.
  Choose Single entry or Bulk import. Choose secret (default) or variable, enter name/value,
  or select a JSON/.env file, review the names and types, then submit. Writes upsert.
  Existing keys of the same type are overwritten. Updates may restart the Space. Empty
  string values are accepted. Do not use variables for confidential data; they can be
  public. Secret values are never read back or included in the update response.
  Each variable has Edit (current value prefilled; key read-only) and each secret has
  Edit (new replacement only, masked by default; old value cannot be read). Both use the
  existing validated upsert API. Secret replacement requires a nonempty new value; for
  an intentionally empty value use the existing single-entry form.
* **Logs**: Build log or Container log. Auto-follow is on by default. Scroll up or choose
  Scroll lock to stop auto-follow; Bottom or disabling scroll lock resumes following.
  The virtualized dark console displays ANSI foreground colors, timestamp color, log-level
  highlighting and line numbers; it strips unsafe control sequences and does not execute HTML.
  Pause stops the request, Resume and Reconnect retain existing output and scroll-lock state,
  Clear clears local output. Build and runtime retain separate buffers while the Space
  detail page remains mounted. Switching tab/type closes the inactive stream (only one
  open stream per viewer). Initial connection requests 200 recent lines; subsequent
  reconnects request tail=0 to avoid duplicate replay. Hugging Face does not document a
  resume cursor, so output during an actual disconnection/hidden tab may be missed.
  No fixed lifetime exists for a healthy relay. The backend sends a heartbeat every ~10s
  and revalidates the persisted session/API key and Space/account access every ~5s.
  The browser idle watchdog resets with received data; retry with backoff only on actual
  upstream/transport termination, inactivity, or a manual reconnect. Session expiry,
  revocation, account/token change or loss of authorization stops the relay.
  Log buffer is bounded to approximately
  3000 lines and 500000 characters, including while scroll-locked; older output expires.
  The application does not persist log contents. Upstream logs may themselves contain
  sensitive data; do not print credentials from application code.

## Bulk import

Flat JSON map (all entries use selected target; variable values may be strings, booleans, or numbers):

    {"APP_MODE":"production","PORT":7860,"FEATURE_ENABLED":true,"EMPTY":""}

JSON array (all use selected target):

    [{"key":"APP_MODE","value":"production"},{"key":"PORT","value":"7860"}]

Grouped JSON (both types in one upload, group overrides target):

    {
      "variables": {"APP_MODE":"production","PORT":"7860"},
      "secrets": {"API_TOKEN":"replace-with-real-token"}
    }

.env (all entries use selected target; upload separately for variables and secrets):

    # Settings
    export APP_MODE=production
    PORT=7860
    EMPTY=
    GREETING="hello # world"
    LITERAL='$HOME'

The parser supports BOM, CRLF, optional export, blank lines, comments, single/double quotes,
multiline quoted values, standard double-quote escapes, and empty values. It never executes
shell commands or interpolates variables. JSON variable values may be strings, booleans, or numbers; booleans and numbers are converted to strings (number spelling is preserved without rounding). Secret values must remain strings. Null, nested values, and duplicate properties are rejected. Max 100 entries, 512 KiB request/file, 256 KiB total data, 16 KiB per value,
names 1–128 letters/digits/underscore starting with letter or underscore. The provider may
apply stricter validation. File values remain in memory until submitted/cleared or tab
unmount; no localStorage, Redux cache, app DB, or file upload persistence is added. Browser
devtools can inspect outgoing authenticated requests; only use a trusted device.

The provider has individual upsert endpoints, not a transaction. The backend validates all
entries before any writes, then updates sequentially. Results: APPLIED, FAILED, UNKNOWN
(network/provider did not confirm), NOT_ATTEMPTED (batch stopped). Provider authentication,
rate limits, uncertain outcomes or a 90-second start deadline stop additional writes.
A final in-flight provider request may take up to 25 seconds. Verify actual remote state
before retrying UNKNOWN entries. Closing the UI during an update does not guarantee the
provider operation has stopped. Reimport only entries that need changes.

## Direct API / Swagger

The existing owner session or an active API key with huggingface:manage (not inventory:read)
is required. Existing rate limiting and request-level audit apply. The server checks the
registered account name, account ID and Space inventory before looking up a provider token.
The registered Hugging Face token must have enough access to that Space (read/write for
environment operations, authenticated log access). It is never sent to the browser.
The backend uses the fixed official Hugging Face HTTPS origin, disallows redirects and
sanitizes upstream errors. Use least-privileged fine-grained tokens. No new provider token
configuration is required.

Base:

    /api/v1/huggingface/spaces/account/{accountId}/{owner}/{spaceName}

* GET /environment — {variables:[{key,value}],secrets:[{key}]}
* POST /environment/bulk — {"entries":[{"kind":"SECRET","key":"API_TOKEN","value":"..."}]}
  Both VARIABLE and SECRET accepted; single insert is a one-entry batch.
* GET /logs/build?tail=200 — build log SSE
* GET /logs/run?tail=200 — runtime/container log SSE
  tail must be 0–500; 200 default; events ready, line (JSON text/timestamp),
  heartbeat (independent server keepalive), problem (status/message/retryable).
  A healthy stream stays open until actual transport/provider closure or authorization loss.
  Keepalive heartbeat approximately every 10s; clients should renew only on failure.
  At most 8 streams per backend instance and 8 concurrent environment requests,
  with striped per-Space mutation locks; no unbounded worker queues. Per-stream event
  size and throughput limits apply; no cumulative byte or duration limit disconnects a healthy stream.

Example (set shell variables privately; do not paste real keys in shell history):

    curl -fsS -H "X-API-Key: $IM_API_KEY" "$SPACE_API/environment"
    curl -N -H "X-API-Key: $IM_API_KEY" "$SPACE_API/logs/run?tail=200"
    curl -fsS -X POST -H "X-API-Key: $IM_API_KEY" \
      -H "Content-Type: application/json" --data-binary @payload.json "$SPACE_API/environment/bulk"

Use HTTPS where hosted publicly. Store payload.json securely and remove when no longer
needed. Owner-session writes use the existing authFetch CSRF transport; API-key requests
use existing scope checks. Don't place API keys in query strings. In Swagger UI authorize
with the existing X-API-Key scheme and use the supplied request schema. Use curl -N or
the app for live SSE; Swagger UI may not render events until the connection closes.

## Hosting checklist and acceptance tests

* Deploy behind TLS and keep V3 security configuration. Keep request/response body logging
  off on these routes; only request metadata should go to the existing security audit.
* Disable proxy response buffering for /logs/build and /logs/run (X-Accel-Buffering: no
  is returned), configure proxy read timeout >= 120 seconds for environment bulk operations,
  set request body size limit at or above 512 KiB for this route, and enforce client read
  timeouts and existing rate limits. No wildcard CORS or new public routes.
* Multiple app replicas have independent local stream and mutation concurrency limits.
  Use one active writer per Space across replicas (or implement a distributed lock/queue)
  if concurrently operating the same Space. This version is not a distributed import queue.
* Verify owner can list environment; unauthenticated requests return 401; an inventory-only
  key cannot access these endpoints; huggingface:manage key can. Test account/Space mismatch
  is rejected. Test valid CSRF-required session writes; secret values are never in list or
  write results. Check no request bodies in audit or reverse-proxy logs.
* With a disposable Space and write-capable token, upload each file format and grouped JSON,
  validate duplicate and malformed input rejection, confirm values in provider settings
  and test failed/unknown outcomes. Validate both log types, switching, pause, scroll lock,
  reconnect, token revocation and 429 behavior. Verify provider/container log availability.

This implementation uses the Hub API's documented variable/secret CRUD and log SSE paths.
It was syntax-checked and the isolated frontend parser/decoder tests were executed against
the supplied source snapshot. Full Spring/JDK 25 and Vite builds and live Hub tests need
the actual project dependencies, token and disposable Space. Run --verify --build before
deployment; do not assume a successful source-only install proves production readiness.

Hugging Face references:
https://huggingface.co/docs/huggingface_hub/en/package_reference/hf_api
https://huggingface.co/docs/hub/spaces-gpus#streaming-logs-events-and-metrics
https://huggingface.co/docs/hub/spaces-overview#managing-secrets-and-environment-variables
