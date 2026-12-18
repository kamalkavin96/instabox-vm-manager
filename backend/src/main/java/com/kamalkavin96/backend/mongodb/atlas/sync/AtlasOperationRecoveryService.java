package com.kamalkavin96.backend.mongodb.atlas.sync;

import com.kamalkavin96.backend.mongodb.atlas.account.repository.AtlasAccountRepository;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;
import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasConnectionStatus;

import lombok.RequiredArgsConstructor;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AtlasOperationRecoveryService {
    private static final String RECOVERY_MESSAGE = "Previous operation was interrupted. Please retry.";
    private final JdbcTemplate jdbcTemplate;
    private final AtlasAccountRepository accountRepository;

    @Transactional
    public int recoverAccountOperations(UUID accountId, Instant staleBefore) {
        if (!accountRepository.existsById(accountId)) {
            return 0;
        }
        Timestamp cutoff = Timestamp.from(staleBefore);
        int recovered = 0;
        // Recover account synchronization.
        recovered +=
                jdbcTemplate.update(
                        """
                        UPDATE atlas_accounts
                        SET sync_status = ?,
                            sync_error = ?,
                            updated_at = CURRENT_TIMESTAMP
                        WHERE id = ?
                          AND sync_status = ?
                          AND updated_at < ?
                        """,
                        AtlasSyncStatus.FAILED.name(),
                        RECOVERY_MESSAGE,
                        accountId,
                        AtlasSyncStatus.SYNCING.name(),
                        cutoff);
        // Recover organization synchronization.
        recovered +=
                jdbcTemplate.update(
                        """
                        UPDATE atlas_organizations
                        SET sync_status = ?,
                            sync_error = ?,
                            updated_at = CURRENT_TIMESTAMP
                        WHERE account_id = ?
                          AND sync_status = ?
                          AND updated_at < ?
                        """,
                        AtlasSyncStatus.FAILED.name(),
                        RECOVERY_MESSAGE,
                        accountId,
                        AtlasSyncStatus.SYNCING.name(),
                        cutoff);
        // Recover project synchronization.
        recovered +=
                jdbcTemplate.update(
                        """
                        UPDATE atlas_projects
                        SET sync_status = ?,
                            sync_error = ?,
                            updated_at = CURRENT_TIMESTAMP
                        WHERE account_id = ?
                          AND sync_status = ?
                          AND updated_at < ?
                        """,
                        AtlasSyncStatus.FAILED.name(),
                        RECOVERY_MESSAGE,
                        accountId,
                        AtlasSyncStatus.SYNCING.name(),
                        cutoff);
        // Recover cluster synchronization.
        recovered +=
                jdbcTemplate.update(
                        """
                        UPDATE atlas_clusters
                        SET sync_status = ?,
                            sync_error = ?,
                            updated_at = CURRENT_TIMESTAMP
                        WHERE account_id = ?
                          AND sync_status = ?
                          AND updated_at < ?
                        """,
                        AtlasSyncStatus.FAILED.name(),
                        RECOVERY_MESSAGE,
                        accountId,
                        AtlasSyncStatus.SYNCING.name(),
                        cutoff);
        // Recover interrupted connection testing.
        recovered +=
                jdbcTemplate.update(
                        """
                        UPDATE atlas_cluster_connections
                        SET connection_status = ?,
                            connection_error = ?,
                            updated_at = CURRENT_TIMESTAMP
                        WHERE account_id = ?
                          AND connection_status = ?
                          AND updated_at < ?
                        """,
                        AtlasConnectionStatus.FAILED.name(),
                        RECOVERY_MESSAGE,
                        accountId,
                        AtlasConnectionStatus.TESTING.name(),
                        cutoff);
        return recovered;
    }
}
