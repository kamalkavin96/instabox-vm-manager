-- PostgreSQL. Apply once before enabling the workspace when schema migrations are managed manually.
CREATE TABLE IF NOT EXISTS oracle_instance_ssh_configs (
    instance_db_id BIGINT PRIMARY KEY REFERENCES oracle_instances(id) ON DELETE CASCADE,
    username VARCHAR(128) NOT NULL,
    encrypted_password VARCHAR(8192) NOT NULL,
    fingerprint VARCHAR(128) NOT NULL,
    port INTEGER NOT NULL CHECK (port BETWEEN 1 AND 65535),
    private_address BOOLEAN NOT NULL DEFAULT FALSE
);
