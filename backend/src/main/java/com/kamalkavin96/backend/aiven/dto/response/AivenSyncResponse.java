package com.kamalkavin96.backend.aiven.dto.response;

import com.kamalkavin96.backend.aiven.constant.AivenSyncScope;
import com.kamalkavin96.backend.aiven.constant.AivenSyncStatus;
import com.kamalkavin96.backend.aiven.dto.sync.AivenPersistenceResult;

import java.time.Duration;
import java.time.Instant;

public record AivenSyncResponse(

        AivenSyncScope scope,
        String resourceId,
        AivenSyncStatus status,
        String message,
        AivenPersistenceResult resources,
        Instant startedAt,
        Instant completedAt,
        long durationMs
    ) {
        // =========================================================
        // SUCCESS RESPONSE
        // =========================================================
        public static AivenSyncResponse success(
                AivenSyncScope scope,
                String resourceId,
                AivenPersistenceResult resources,
                Instant startedAt
        ) {
            Instant completedAt = Instant.now();
            return new AivenSyncResponse(
                    scope,
                    resourceId,
                    AivenSyncStatus.SUCCESS,
                    "Synchronization completed successfully",
                    resources,
                    startedAt,
                    completedAt,
                    Duration.between(startedAt, completedAt).toMillis());
        }

        // =========================================================
        // FAILURE RESPONSE
        // =========================================================
        public static AivenSyncResponse failure(
                AivenSyncScope scope,
                String resourceId,
                String message,
                Instant startedAt
        ) {
            Instant completedAt = Instant.now();
            return new AivenSyncResponse(
                    scope,
                    resourceId,
                    AivenSyncStatus.FAILED,
                    message,
                    AivenPersistenceResult.empty(),
                    startedAt,
                    completedAt,
                    Duration.between(startedAt, completedAt).toMillis());
        }
}
