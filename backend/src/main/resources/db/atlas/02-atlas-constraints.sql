BEGIN;
-- =========================================================
-- 1. COMPOSITE UNIQUE CONSTRAINTS
-- =========================================================
ALTER TABLE atlas_organizations
ADD CONSTRAINT uk_atlas_org_hierarchy UNIQUE (id, account_id);
ALTER TABLE atlas_projects
ADD CONSTRAINT uk_atlas_project_hierarchy UNIQUE (
        id,
        organization_id,
        account_id
    );
ALTER TABLE atlas_clusters
ADD CONSTRAINT uk_atlas_cluster_hierarchy UNIQUE (
        id,
        project_id,
        organization_id,
        account_id
    );
-- =========================================================
-- 2. ORGANIZATION FOREIGN KEY
-- =========================================================
ALTER TABLE atlas_organizations
ADD CONSTRAINT fk_atlas_org_account FOREIGN KEY (account_id) REFERENCES atlas_accounts (id) ON DELETE RESTRICT;
-- =========================================================
-- 3. PROJECT COMPOSITE FOREIGN KEY
-- =========================================================
ALTER TABLE atlas_projects
ADD CONSTRAINT fk_atlas_project_org FOREIGN KEY (
        organization_id,
        account_id
    ) REFERENCES atlas_organizations (id, account_id) ON DELETE RESTRICT;
-- =========================================================
-- 4. CLUSTER COMPOSITE FOREIGN KEY
-- =========================================================
ALTER TABLE atlas_clusters
ADD CONSTRAINT fk_atlas_cluster_project FOREIGN KEY (
        project_id,
        organization_id,
        account_id
    ) REFERENCES atlas_projects (
        id,
        organization_id,
        account_id
    ) ON DELETE RESTRICT;
-- =========================================================
-- 5. CONNECTION COMPOSITE FOREIGN KEY
-- =========================================================
ALTER TABLE atlas_cluster_connections
ADD CONSTRAINT fk_atlas_connection_cluster FOREIGN KEY (
        cluster_id,
        project_id,
        organization_id,
        account_id
    ) REFERENCES atlas_clusters (
        id,
        project_id,
        organization_id,
        account_id
    ) ON DELETE RESTRICT;
-- =========================================================
-- 6. RESOURCE UNIQUENESS
-- =========================================================
CREATE UNIQUE INDEX IF NOT EXISTS uk_atlas_org_account_external_id ON atlas_organizations (account_id, organization_id);
CREATE UNIQUE INDEX IF NOT EXISTS uk_atlas_project_account_external_id ON atlas_projects (account_id, project_id);
CREATE UNIQUE INDEX IF NOT EXISTS uk_atlas_cluster_project_name ON atlas_clusters (
    account_id,
    project_id,
    cluster_name
);
CREATE UNIQUE INDEX IF NOT EXISTS uk_atlas_connection_cluster_name ON atlas_cluster_connections (cluster_id, connection_name);
-- =========================================================
-- 7. SINGLE DEFAULT CONNECTION
-- =========================================================
CREATE UNIQUE INDEX IF NOT EXISTS uk_atlas_connection_one_default ON atlas_cluster_connections (cluster_id)
WHERE default_connection = true;
-- =========================================================
-- 8. CONNECTION PORT VALIDATION
-- =========================================================
ALTER TABLE atlas_cluster_connections
ADD CONSTRAINT ck_atlas_connection_port CHECK (
        port IS NULL
        OR port BETWEEN 1 AND 65535
    );
COMMIT;