# External scheduler runtime

Infrastructure Manager is the authenticated control plane only. Its existing /api/v1/instabox/manager API and React UI remain the same. The provider job engine, processor and lifecycle state machine now run in the separate infrastructure-job-scheduler application. The shared PostgreSQL tables/row IDs are unchanged. No scheduler job thread is started by this application; unrelated existing application scheduling remains untouched.

The main application seeds job definitions and VM target records, reads job and VM trace status, validates configuration, increments the config revision and updates due timestamps. The scheduler independently observes those changes and updates leases, counters and per-target execution state. It uses the same DB and existing organization credentials. Keep the shared entity mappings, job IDs, and ProviderResourceLock protocol compatible when changing either app.

Stop the old Infrastructure Manager runtime before enabling the new service. Build and deploy this patched application first. No schema reset or credentials migration is required. The standalone scheduler defaults to execution-disabled; enable only after validating the shared database and reviewing in-flight VM states. See the generated scheduler project's README for detailed cutover and rollback.

An enabled job with status AWAITING_WORKER has no owner; check the separate worker service. RECOVERING means its last lease expired. If automation is disabled during a suspend/resume cycle, the VM can remain suspended; inspect it before resuming or resetting review.

The shared session-level PostgreSQL lifecycle advisory lock coordinates API individual/bulk start, stop, suspend, resume with the new scheduler. Use a direct PostgreSQL connection (not transaction pooling), adequate connection budgets and TLS in production. Manual mutation and worker requests can return 409 when the same resource is busy. The API defaults to 12 extra physical lock connections maximum (SCHEDULER_RESOURCE_LOCK_LIMIT). The existing 10-request bulk cap is preserved. The lock is not a guarantee against direct provider operations from external systems or completion of asynchronous operations after provider acceptance.

Install additional job types via a ProviderJobDefinition bean here and matching ProviderJobProcessor bean in the external worker; retain validated non-secret config, revision and ID contracts. A new provider needs its own authenticated configuration API/UI. No frontend build is required for this extraction.
