-- =========================================================
-- MONGODB ATLAS DATABASE INTEGRITY CHECK
-- =========================================================
-- 1. Organizations without valid accounts
SELECT o.id,
    o.account_id
FROM atlas_organizations o
    LEFT JOIN atlas_accounts a ON a.id = o.account_id
WHERE a.id IS NULL;
-- 2. Projects with invalid organization hierarchy
SELECT p.id,
    p.account_id,
    p.organization_id
FROM atlas_projects p
    LEFT JOIN atlas_organizations o ON o.id = p.organization_id
    AND o.account_id = p.account_id
WHERE o.id IS NULL;
-- 3. Clusters with invalid project hierarchy
SELECT c.id,
    c.account_id,
    c.organization_id,
    c.project_id
FROM atlas_clusters c
    LEFT JOIN atlas_projects p ON p.id = c.project_id
    AND p.account_id = c.account_id
    AND p.organization_id = c.organization_id
WHERE p.id IS NULL;
-- 4. Connections with invalid cluster hierarchy
SELECT cc.id,
    cc.account_id,
    cc.organization_id,
    cc.project_id,
    cc.cluster_id
FROM atlas_cluster_connections cc
    LEFT JOIN atlas_clusters c ON c.id = cc.cluster_id
    AND c.account_id = cc.account_id
    AND c.organization_id = cc.organization_id
    AND c.project_id = cc.project_id
WHERE c.id IS NULL;
-- 5. Duplicate organizations
SELECT account_id,
    organization_id,
    COUNT(*)
FROM atlas_organizations
GROUP BY account_id,
    organization_id
HAVING COUNT(*) > 1;
-- 6. Duplicate projects
SELECT account_id,
    project_id,
    COUNT(*)
FROM atlas_projects
GROUP BY account_id,
    project_id
HAVING COUNT(*) > 1;
-- 7. Duplicate clusters
SELECT account_id,
    project_id,
    cluster_name,
    COUNT(*)
FROM atlas_clusters
GROUP BY account_id,
    project_id,
    cluster_name
HAVING COUNT(*) > 1;
-- 8. Duplicate connection names
SELECT cluster_id,
    connection_name,
    COUNT(*)
FROM atlas_cluster_connections
GROUP BY cluster_id,
    connection_name
HAVING COUNT(*) > 1;
-- 9. Invalid default connection count
SELECT cluster_id,
    COUNT(*) AS total_connections,
    COUNT(*) FILTER (
        WHERE default_connection = true
    ) AS default_connections
FROM atlas_cluster_connections
GROUP BY cluster_id
HAVING COUNT(*) FILTER (
        WHERE default_connection = true
    ) <> 1;