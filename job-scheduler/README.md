# Infrastructure Job Scheduler

Independent Spring Boot (4.1.2), Java 25, Maven service. The existing Infrastructure Manager remains the sole authenticated HTTP control plane and the only backend used by React. This service reads configuration and writes execution status directly through the same PostgreSQL database. No service-to-service HTTP token, Google OAuth client, public mutation API, React build, SSH runtime, or additional database is required.

## Architecture

    React -> existing Infrastructure Manager API -> PostgreSQL
                                                   ^       |
                                                   |       v
                                    provider trace |  independent scheduler
                                                   |       |
                                                   +-------+ -> provider API

* `provider_jobs`: stable provider/job ID, enable flag, versioned config, next-run timestamp, owner lease, heartbeat, status and run counters. Same entity and row identifiers as before.
* `instabox_vm_cycles`: one record per VM, opt-in, phase, persisted intent, provider operation identity, timestamps, cooldown, errors and counters.
* `instabox_machines`, `instabox_organization`: existing inventory and provider credentials. The worker reads organization credentials and refreshes selected inventory, not SSH.
* The control poll checks only job rows every 3 seconds by default. Each process creates a single virtual thread per provider with supported enabled jobs, services its jobs serially, parks until a due time/heartbeat, and releases it when all jobs are disabled. There is no permanent per-VM thread. A lightweight database poll remains to discover enable/config changes.
* Each job is protected by a renewable 180-second owner lease and configuration revision. Replicas may compete for leases, so only the current owner can claim/renew/finish that job; run one worker instance initially. The owner refreshes its lease and checks revisions before submitting provider mutations. A PostgreSQL session advisory lock additionally coordinates worker lifecycle operations with updated API individual and bulk lifecycle operations. It is held only during the operation, including verification/persisting intent, and released by closing the direct database session. Use a direct/session-mode PostgreSQL connection, **not transaction-mode connection pooling**.
* An interrupted or ambiguous provider request retains durable intent and enters REVIEW, rather than automatically replaying the mutation. Provider-side operations can continue even after our HTTP response; timings are best effort. Disabling a job prevents new operations after the next lease check; an already submitted operation is not canceled.
* Config and state remain compatible with the existing Manager screen, including a resume delay of one second **after confirmed suspension**, with provider cooldown still taking precedence. Inventory discovery without due targets remains the existing five-minute upper check interval.

## Build and configure

Install JDK 25 and Maven 3.9+, then:

```sh
export JAVA_HOME=$(/usr/libexec/java_home -v 25)  # macOS
export PATH="$JAVA_HOME/bin:$PATH"
mvn -B -ntp clean package
cp .env.example .env
# Edit .env privately: use your existing database values, leave execution false initially.
set -a
source .env
set +a
java -jar target/infrastructure-job-scheduler.jar
```

The example is not automatically loaded by Spring. Use exported environment variables locally, runtime secrets on a host. Quote shell-sensitive values in your private .env. Never commit it. Set the exact same database, username and password as the existing application; it uses `POSTGRES_PASS`, not `POSTGRES_PASSWORD`. Spring's `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME` and `SPRING_DATASOURCE_PASSWORD` overrides are supported. In production use TLS with certificate verification (the provider's trusted CA) in the JDBC URL. Do not expose this database publicly. The worker uses schema validation only, never creates/updates tables or executes schema initialization SQL.

| Environment | Default / meaning |
|---|---|
| POSTGRES_HOST, POSTGRES_PORT, POSTGRES_USER, POSTGRES_PASS | existing deployment's database settings |
| POSTGRES_DB | instabox_db |
| SCHEDULER_EXECUTION_ENABLED | false; deliberately requires explicit true |
| SCHEDULER_CONTROL_POLL_MS | 3000 ms discovery/revision polling |
| SCHEDULER_DB_POOL_SIZE | 4 JPA connections maximum |
| SCHEDULER_RESOURCE_LOCK_LIMIT | 2 extra temporary physical lock connections per instance |
| SCHEDULER_BIND_ADDRESS | 127.0.0.1 (local); Docker sets 0.0.0.0 |
| SERVER_PORT | 8081 (local); Docker sets 7860 |
| INSTABOX_API_BASE_URL | https://api.instabox.sh/v1 |

Budget database connections across both processes (the API's lock limit defaults to 12; configure SCHEDULER_RESOURCE_LOCK_LIMIT in its environment as needed, taking the 10-request bulk concurrency into account). Keep both hosts' system clocks synchronized. Logs go to stdout; never expose the DB settings or provider credentials. Only GET / (liveness) and /actuator/health (health with details suppressed) are exposed. No management or job API is hosted here. Keep the worker private when possible.

## Safe cutover: important

1. Back up your database and commit your existing application changes. Generate both apps and build/test them first, but keep scheduler execution **false**. Run the worker in the same database/environment only after the main application has created the existing tables.
2. Gracefully stop the old Infrastructure Manager process, which still owns its embedded job engine. Check that no lifecycle operation is in flight, especially any VM in VERIFY_SUSPEND, WAIT_RESUME, VERIFY_RESUME, or REVIEW. Do not run the old embedded scheduler alongside the new worker. If the old process crashed, wait for its existing 180-second lease to expire and inspect pending provider intents. Do not clear leases or reset tables to force a takeover.
3. Deploy/start the patched Infrastructure Manager. Keep the same authentication, frontend assets, PostgreSQL settings and URL. Job configuration and targets are retained. Enabled jobs with no active worker display AWAITING_WORKER; expired leases display RECOVERING.
4. Start the new scheduler with execution=false and check `curl -fsS http://127.0.0.1:8081/actuator/health`. Health confirms application/database readiness, not that any job is enabled or running.
5. Restart only the scheduler with `SCHEDULER_EXECUTION_ENABLED=true`. Use the existing Instabox Manager UI to check that worker/heartbeat, due time and VM traces are updating. Test one opted-in VM first, then expand.
6. To pause the whole worker without deleting configuration, gracefully stop it (allow up to 110 seconds for the in-flight work) or restart with execution=false. A managed suspension may remain suspended until a worker resumes the job; review suspended VMs before disabling or stopping automation. A new process recovers state from PostgreSQL.

Rollback: stop the worker first, allow current provider calls to finish and inspect unresolved intents; then restore the API installer's source backup, rebuild, and redeploy the prior version. Provider-side actions already performed are not undone; no schema rollback is needed.

## Docker/hosting

After a successful Maven build:

```sh
docker build -t infrastructure-job-scheduler .
docker run --rm --name infrastructure-job-scheduler --env-file .env \
  -p 127.0.0.1:8081:7860 infrastructure-job-scheduler
```

The image uses a non-root user, port 7860, the Java 25 JRE, and console logging. For an always-on hosting service, set environment secrets and explicitly enable execution after cutover. Never rely on a hosting plan that sleeps or stops the process for time-sensitive jobs. Do not grant this service ingress for infrastructure mutations. For a Docker Hugging Face Space, upload Dockerfile and the prebuilt target/infrastructure-job-scheduler.jar (or generate the artifact in your CI); set secrets in Space settings, and use an always-on plan if exact scheduling matters.

## Adding providers / jobs

The engine is provider-agnostic under `jobs/service`. Add a Spring bean implementing `ProviderJobProcessor` with a stable provider and job key, defaults, declarative config definition, validation, and a bounded `run(Context)` returning the next due time and processed count. Use `Context.active()` before remote changes, a durable intent before mutations, and `ProviderResourceLock` for shared-resource coordination. No engine changes are required. Use a separate provider-specific trace entity if needed, and migrate its schema through the main/control-plane deployment first. Register its matching non-running `ProviderJobDefinition` in Infrastructure Manager so the UI can validate and display it. Existing Instabox catalog renders multiple registered Instabox jobs; additional providers need their corresponding authenticated Manager API/UI. Keep shared entities, config contracts and advisory lock key stable between deployments. Do not put credentials in job config.

Tests: `mvn -B -ntp test`. The optional cross-connection PostgreSQL test is enabled by setting SCHEDULER_TEST_JDBC_URL, SCHEDULER_TEST_DB_USER, and SCHEDULER_TEST_DB_PASS to a **test database**. It only acquires/relinquishes temporary advisory locks. Default tests use mocked provider APIs and do not alter real VMs.
