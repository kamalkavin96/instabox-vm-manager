package com.kamalkavin96.backend.mongodb.atlas.sync;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasConflictException;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;

import org.springframework.jdbc.core.JdbcTemplate;

import org.springframework.scheduling.annotation.Scheduled;

import org.springframework.stereotype.Component;

import java.sql.Timestamp;

import java.time.Duration;
import java.time.Instant;

import java.util.List;
import java.util.UUID;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(
        prefix = "mongodb.atlas.recovery",
        name = "enabled",
        havingValue = "true"
)
public class AtlasOperationRecoveryScheduler {

    private static final Duration STALE_THRESHOLD =
            Duration.ofMinutes(5);

    private final JdbcTemplate jdbcTemplate;

    private final AtlasSyncCoordinator syncCoordinator;

    private final AtlasOperationRecoveryService recoveryService;


    @Scheduled(
            initialDelay = 60_000,
            fixedDelay = 60_000
    )
    public void recoverInterruptedOperations() {

        Instant staleBefore =
                Instant.now().minus(STALE_THRESHOLD);

        List<UUID> accountIds =
                findAffectedAccounts(staleBefore);

        for (UUID accountId : accountIds) {

            try {

                int recovered = syncCoordinator.execute(
                        accountId,
                        () -> recoveryService
                                .recoverAccountOperations(
                                        accountId,
                                        staleBefore
                                )
                );

                if (recovered > 0) {

                    log.info(
                            "Recovered interrupted Atlas operations: accountId={}, recovered={}",
                            accountId,
                            recovered
                    );
                }

            } catch (AtlasConflictException exception) {

                // Another instance is operating on this account.
                // Skip and retry during the next recovery cycle.

                log.debug(
                        "Skipping Atlas recovery for busy account: {}",
                        accountId
                );

            } catch (RuntimeException exception) {

                log.warn(
                        "Atlas operation recovery failed: accountId={}, exceptionType={}",
                        accountId,
                        exception.getClass().getSimpleName()
                );
            }
        }
    }


    private List<UUID> findAffectedAccounts(
            Instant staleBefore
    ) {

        Timestamp cutoff =
                Timestamp.from(staleBefore);

        return jdbcTemplate.queryForList(
                """
                SELECT id AS account_id
                FROM atlas_accounts
                WHERE sync_status = 'SYNCING'
                  AND updated_at < ?

                UNION

                SELECT account_id
                FROM atlas_organizations
                WHERE sync_status = 'SYNCING'
                  AND updated_at < ?

                UNION

                SELECT account_id
                FROM atlas_projects
                WHERE sync_status = 'SYNCING'
                  AND updated_at < ?

                UNION

                SELECT account_id
                FROM atlas_clusters
                WHERE sync_status = 'SYNCING'
                  AND updated_at < ?

                UNION

                SELECT account_id
                FROM atlas_cluster_connections
                WHERE connection_status = 'TESTING'
                  AND updated_at < ?
                """,

                UUID.class,

                cutoff,
                cutoff,
                cutoff,
                cutoff,
                cutoff
        );
    }
}