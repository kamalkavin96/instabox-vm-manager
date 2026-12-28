-- Optional manual PostgreSQL DDL only for deployments that do not use
-- Spring/Hibernate ddl-auto=update. Run against the app's existing database.
-- No credentials, provider calls, or enabled jobs are seeded by this script.
begin;

create table if not exists provider_jobs (
    id varchar(100) primary key,
    provider varchar(40) not null,
    job_key varchar(60) not null,
    enabled boolean not null,
    config jsonb not null,
    config_revision bigint not null,
    next_run_at timestamptz,
    worker_owner varchar(100),
    worker_name varchar(100),
    lease_until timestamptz,
    heartbeat_at timestamptz,
    last_started_at timestamptz,
    last_finished_at timestamptz,
    status varchar(24) not null,
    last_error varchar(240),
    run_count bigint not null,
    last_processed_count integer not null,
    updated_at timestamptz not null,
    constraint uq_provider_job unique (provider,job_key)
);

create table if not exists instabox_vm_cycles (
    machine_id varchar(128) primary key,
    version bigint not null,
    enabled boolean not null,
    phase varchar(30) not null,
    state varchar(64),
    desired_state varchar(64),
    provider_revision bigint,
    provider_operation_id varchar(128),
    runtime_ready boolean,
    vault boolean,
    max_run_minutes integer,
    auto_suspend_after_seconds integer,
    run_started_at timestamptz,
    cycle_run_start timestamptz,
    last_cycled_run_start timestamptz,
    cooldown_until timestamptz,
    last_cooldown_until timestamptz,
    next_check_at timestamptz,
    next_suspend_at timestamptz,
    next_resume_at timestamptz,
    phase_since timestamptz,
    last_checked_at timestamptz,
    last_suspend_requested_at timestamptz,
    last_suspend_accepted_at timestamptz,
    last_suspended_at timestamptz,
    last_resume_requested_at timestamptz,
    last_resume_accepted_at timestamptz,
    last_resumed_at timestamptz,
    pending_token varchar(128),
    pending_operation_id varchar(128),
    suspend_operation_id varchar(128),
    last_suspend_operation_id varchar(128),
    last_resume_operation_id varchar(128),
    message varchar(240),
    last_error varchar(240),
    last_failure_message varchar(240),
    last_failure_at timestamptz,
    confirmed_suspensions bigint not null,
    confirmed_resumes bigint not null,
    completed_cycles bigint not null,
    read_failures integer not null,
    updated_at timestamptz not null
);
create index if not exists idx_instabox_cycle_due on instabox_vm_cycles(enabled,next_check_at);
commit;
