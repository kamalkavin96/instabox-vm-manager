-- Optional for deployments with Hibernate ddl-auto disabled.
-- Run against the existing Infrastructure Manager PostgreSQL database.
CREATE TABLE IF NOT EXISTS instabox_machine_notes (
    machine_pk BIGINT PRIMARY KEY REFERENCES instabox_machines(id) ON DELETE CASCADE,
    note_text TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    revision BIGINT NOT NULL
);
