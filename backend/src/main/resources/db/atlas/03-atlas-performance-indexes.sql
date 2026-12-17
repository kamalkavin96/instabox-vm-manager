-- =========================================================
-- MONGODB ATLAS PERFORMANCE INDEXES
-- =========================================================
-- =========================================================
-- ACCOUNT LIST
-- =========================================================
CREATE INDEX IF NOT EXISTS idx_atlas_account_created_id ON atlas_accounts (created_at DESC, id DESC);
-- =========================================================
-- ORGANIZATION LIST
-- =========================================================
CREATE INDEX IF NOT EXISTS idx_atlas_org_account_created_id ON atlas_organizations (
    account_id,
    created_at DESC,
    id DESC
);
-- =========================================================
-- PROJECT LIST
-- =========================================================
CREATE INDEX IF NOT EXISTS idx_atlas_project_account_created_id ON atlas_projects (
    account_id,
    created_at DESC,
    id DESC
);
CREATE INDEX IF NOT EXISTS idx_atlas_project_org_created_id ON atlas_projects (
    organization_id,
    created_at DESC,
    id DESC
);
-- =========================================================
-- CLUSTER LIST
-- =========================================================
CREATE INDEX IF NOT EXISTS idx_atlas_cluster_account_created_id ON atlas_clusters (
    account_id,
    created_at DESC,
    id DESC
);
CREATE INDEX IF NOT EXISTS idx_atlas_cluster_org_created_id ON atlas_clusters (
    organization_id,
    created_at DESC,
    id DESC
);
CREATE INDEX IF NOT EXISTS idx_atlas_cluster_project_created_id ON atlas_clusters (
    project_id,
    created_at DESC,
    id DESC
);
-- =========================================================
-- CONNECTION LIST
-- =========================================================
CREATE INDEX IF NOT EXISTS idx_atlas_connection_cluster_default_name ON atlas_cluster_connections (
    cluster_id,
    default_connection DESC,
    connection_name ASC
);
-- =========================================================
-- INTERRUPTED ACCOUNT SYNC RECOVERY
-- =========================================================
CREATE INDEX IF NOT EXISTS idx_atlas_account_stale_sync ON atlas_accounts (updated_at, id)
WHERE sync_status = 'SYNCING';
-- =========================================================
-- INTERRUPTED ORGANIZATION SYNC RECOVERY
-- =========================================================
CREATE INDEX IF NOT EXISTS idx_atlas_org_stale_sync ON atlas_organizations (updated_at, account_id)
WHERE sync_status = 'SYNCING';
-- =========================================================
-- INTERRUPTED PROJECT SYNC RECOVERY
-- =========================================================
CREATE INDEX IF NOT EXISTS idx_atlas_project_stale_sync ON atlas_projects (updated_at, account_id)
WHERE sync_status = 'SYNCING';
-- =========================================================
-- INTERRUPTED CLUSTER SYNC RECOVERY
-- =========================================================
CREATE INDEX IF NOT EXISTS idx_atlas_cluster_stale_sync ON atlas_clusters (updated_at, account_id)
WHERE sync_status = 'SYNCING';
-- =========================================================
-- INTERRUPTED CONNECTION TEST RECOVERY
-- =========================================================
CREATE INDEX IF NOT EXISTS idx_atlas_connection_stale_test ON atlas_cluster_connections (updated_at, account_id)
WHERE connection_status = 'TESTING';