-- Add-on migration for My Apps logo support if Hibernate ddl-auto is validate/none.
-- Run after schema-postgresql.sql (or after the original tool_apps table exists).
ALTER TABLE tool_apps ADD COLUMN IF NOT EXISTS logo_version uuid;
CREATE TABLE IF NOT EXISTS tool_app_logos (
    app_id uuid PRIMARY KEY,
    logo_version uuid NOT NULL,
    png_base64 text NOT NULL,
    updated_at timestamptz NOT NULL
);
