-- Manual migration for deployments without Hibernate schema auto-update.
CREATE TABLE IF NOT EXISTS tool_useful_apps (
    id uuid PRIMARY KEY,
    name varchar(160) NOT NULL,
    app_url varchar(2048) NOT NULL,
    category varchar(64) NOT NULL,
    tags varchar(600) NOT NULL,
    description varchar(500) NOT NULL,
    pinned boolean NOT NULL,
    logo_version uuid,
    revision bigint NOT NULL,
    created_at timestamptz NOT NULL,
    updated_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_useful_apps_category ON tool_useful_apps(category);
CREATE INDEX IF NOT EXISTS idx_useful_apps_pinned_name ON tool_useful_apps(pinned,name);
CREATE INDEX IF NOT EXISTS idx_useful_apps_updated ON tool_useful_apps(updated_at);
CREATE TABLE IF NOT EXISTS tool_useful_app_logos (
    app_id uuid PRIMARY KEY,
    logo_version uuid NOT NULL,
    png_base64 text NOT NULL,
    updated_at timestamptz NOT NULL
);
