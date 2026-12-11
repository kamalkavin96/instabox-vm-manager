package com.kamalkavin96.backend.aiven.dto.response;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import com.kamalkavin96.backend.aiven.constant.AivenSyncScope;
import com.kamalkavin96.backend.aiven.constant.AivenSyncStatus;

import com.kamalkavin96.backend.aiven.dto.sync.AivenPersistenceResult;

public record AivenBulkSyncResponse(

        AivenSyncScope scope,

        AivenSyncStatus status,

        int totalAccounts,

        int successfulAccounts,

        int failedAccounts,

        AivenPersistenceResult resources,

        List<AivenSyncResponse> results,

        Instant startedAt,

        Instant completedAt,

        long durationMs

) {

    public static AivenBulkSyncResponse from(
            List<AivenSyncResponse> results,
            Instant startedAt) {

        List<AivenSyncResponse> immutableResults = List.copyOf(results);

        int totalAccounts = immutableResults.size();

        int successfulAccounts = (int) immutableResults
                .stream()
                .filter(result -> result.status() == AivenSyncStatus.SUCCESS)
                .count();

        int failedAccounts = totalAccounts - successfulAccounts;

        AivenPersistenceResult resources = immutableResults.stream()

                .filter(result -> result.status() == AivenSyncStatus.SUCCESS)

                .map(AivenSyncResponse::resources)

                .reduce(
                        AivenPersistenceResult.empty(),
                        AivenPersistenceResult::merge);

        AivenSyncStatus status;

        if (failedAccounts == 0) {

            status = AivenSyncStatus.SUCCESS;

        } else if (successfulAccounts == 0) {

            status = AivenSyncStatus.FAILED;

        } else {

            status = AivenSyncStatus.PARTIAL_SUCCESS;
        }

        Instant completedAt = Instant.now();

        return new AivenBulkSyncResponse(

                AivenSyncScope.ALL_ACCOUNTS,

                status,

                totalAccounts,

                successfulAccounts,

                failedAccounts,

                resources,

                immutableResults,

                startedAt,

                completedAt,

                Duration.between(
                        startedAt,
                        completedAt).toMillis());
    }
}