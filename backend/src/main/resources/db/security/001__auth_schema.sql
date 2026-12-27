-- Dedicated, additive PostgreSQL migration. Safe to run repeatedly.
-- Existing provider tables and Hibernate ddl-auto are untouched.
CREATE SCHEMA IF NOT EXISTS security;

CREATE TABLE IF NOT EXISTS security.users (
    singleton boolean PRIMARY KEY DEFAULT TRUE CHECK (singleton),
    google_subject varchar(255) NOT NULL UNIQUE,
    email varchar(320) NOT NULL,
    display_name varchar(255) NOT NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_login_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS security.api_keys (
    id uuid PRIMARY KEY,
    owner_subject varchar(255) NOT NULL REFERENCES security.users(google_subject),
    name varchar(100) NOT NULL CHECK (length(trim(name)) > 0),
    key_hash char(64) NOT NULL UNIQUE,
    prefix varchar(24) NOT NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at timestamptz NOT NULL,
    revoked_at timestamptz,
    last_used_at timestamptz,
    CHECK (expires_at > created_at)
);
CREATE INDEX IF NOT EXISTS auth_api_keys_owner_idx ON security.api_keys(owner_subject, created_at DESC);

-- PostgreSQL layout required by Spring Session JDBC.
CREATE TABLE IF NOT EXISTS security.spring_session (
    PRIMARY_ID char(36) NOT NULL PRIMARY KEY,
    SESSION_ID char(36) NOT NULL UNIQUE,
    CREATION_TIME bigint NOT NULL,
    LAST_ACCESS_TIME bigint NOT NULL,
    MAX_INACTIVE_INTERVAL integer NOT NULL,
    EXPIRY_TIME bigint NOT NULL,
    PRINCIPAL_NAME varchar(100)
);
CREATE INDEX IF NOT EXISTS auth_session_expiry_idx ON security.spring_session(EXPIRY_TIME);
CREATE INDEX IF NOT EXISTS auth_session_principal_idx ON security.spring_session(PRINCIPAL_NAME);
CREATE TABLE IF NOT EXISTS security.spring_session_attributes (
    SESSION_PRIMARY_ID char(36) NOT NULL REFERENCES security.spring_session(PRIMARY_ID) ON DELETE CASCADE,
    ATTRIBUTE_NAME varchar(200) NOT NULL,
    ATTRIBUTE_BYTES bytea NOT NULL,
    PRIMARY KEY (SESSION_PRIMARY_ID, ATTRIBUTE_NAME)
);
