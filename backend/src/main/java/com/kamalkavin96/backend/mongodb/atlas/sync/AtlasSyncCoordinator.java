package com.kamalkavin96.backend.mongodb.atlas.sync;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasConflictException;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Component;

import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

@Component
@RequiredArgsConstructor
public class AtlasSyncCoordinator {

    private final AtlasDatabaseLockService databaseLockService;

    private final Set<UUID> activeAccounts = ConcurrentHashMap.newKeySet();

    public <T> T execute(
            UUID accountId,
            Supplier<T> operation) {

        if (!activeAccounts.add(accountId)) {

            throw new AtlasConflictException(
                    "ATLAS_SYNC_IN_PROGRESS",
                    "Another operation is running for this Atlas account");
        }

        try {

            return databaseLockService.execute(
                    accountId,
                    operation);

        } finally {

            activeAccounts.remove(accountId);
        }
    }

    public boolean isSyncing(UUID accountId) {

        return activeAccounts.contains(accountId);
    }

    public int activeCount() {

        return activeAccounts.size();
    }

    public Set<UUID> activeAccountIds() {

        return Set.copyOf(activeAccounts);
    }
}