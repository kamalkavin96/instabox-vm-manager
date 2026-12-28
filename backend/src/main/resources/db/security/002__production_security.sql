-- V3 additive migration. Apply after 001__auth_schema.sql.
-- Existing unscoped keys are explicitly revoked instead of implicitly inheriting
-- administrator permissions. Key records and hashes remain for history.
CREATE TABLE IF NOT EXISTS security.api_key_scopes (
    api_key_id uuid NOT NULL REFERENCES security.api_keys(id) ON DELETE CASCADE,
    scope varchar(50) NOT NULL,
    PRIMARY KEY (api_key_id, scope)
);
UPDATE security.api_keys k SET revoked_at = CURRENT_TIMESTAMP
WHERE k.revoked_at IS NULL
  AND NOT EXISTS (SELECT 1 FROM security.api_key_scopes s WHERE s.api_key_id = k.id);

CREATE TABLE IF NOT EXISTS security.rate_limit_windows (
    bucket varchar(300) NOT NULL,
    window_start bigint NOT NULL,
    hits integer NOT NULL CHECK (hits >= 1),
    PRIMARY KEY (bucket, window_start)
);
CREATE INDEX IF NOT EXISTS auth_rate_window_idx ON security.rate_limit_windows(window_start);

CREATE TABLE IF NOT EXISTS security.audit_events (
    id uuid PRIMARY KEY,
    occurred_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actor_type varchar(24) NOT NULL,
    actor_subject varchar(255),
    key_id uuid,
    target_id uuid,
    event_type varchar(40) NOT NULL,
    http_method varchar(12),
    route varchar(255) NOT NULL,
    peer_address varchar(64),
    status integer,
    outcome varchar(24) NOT NULL,
    duration_ms bigint
);
CREATE INDEX IF NOT EXISTS auth_audit_event_time_idx ON security.audit_events(occurred_at DESC, id DESC);
