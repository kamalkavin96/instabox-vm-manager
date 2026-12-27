-- Optional initial PostgreSQL migration for deployments that use ddl-auto=validate/none.
-- Do not run if your migration system already created these new tables.
CREATE TABLE IF NOT EXISTS tool_apps (
  id uuid PRIMARY KEY, name varchar(160) NOT NULL, app_url varchar(2048) NOT NULL,
  description varchar(3000) NOT NULL, provider_id varchar(80) NOT NULL,
  hosting_account varchar(200) NOT NULL, hosting_resource varchar(240) NOT NULL,
  region varchar(120) NOT NULL, environment varchar(100) NOT NULL, category varchar(100) NOT NULL,
  tags varchar(600) NOT NULL, pinned boolean NOT NULL,
  docs_url varchar(2048), repository_url varchar(2048), monitoring_url varchar(2048),
  health_url varchar(2048), monitor_enabled boolean NOT NULL, check_interval_seconds integer NOT NULL,
  last_status varchar(16), last_http_status integer, last_latency_ms bigint,
  last_check_message varchar(160), last_checked_at timestamptz, next_check_at timestamptz,
  check_generation uuid NOT NULL, probe_token uuid, probe_lease_until timestamptz,
  revision bigint NOT NULL, created_at timestamptz NOT NULL, updated_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tool_apps_provider ON tool_apps(provider_id);
CREATE INDEX IF NOT EXISTS idx_tool_apps_due ON tool_apps(monitor_enabled,next_check_at);
CREATE INDEX IF NOT EXISTS idx_tool_apps_favorite ON tool_apps(pinned,name);
CREATE INDEX IF NOT EXISTS idx_tool_apps_status ON tool_apps(monitor_enabled,last_status);
CREATE TABLE IF NOT EXISTS tool_app_checks (
  id uuid PRIMARY KEY, app_id uuid NOT NULL, check_generation uuid NOT NULL,
  checked_at timestamptz NOT NULL, status varchar(16) NOT NULL,
  http_status integer, latency_ms bigint NOT NULL, message varchar(160) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tool_checks_app_time ON tool_app_checks(app_id,check_generation,checked_at);
CREATE INDEX IF NOT EXISTS idx_tool_checks_retention ON tool_app_checks(checked_at);
