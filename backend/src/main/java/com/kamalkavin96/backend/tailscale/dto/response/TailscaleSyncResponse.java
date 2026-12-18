package com.kamalkavin96.backend.tailscale.dto.response;

import java.util.List;

public record TailscaleSyncResponse(

        String status,
        int totalAccounts,
        int successfulAccounts,
        int failedAccounts,
        List<SyncFailure> failures
    ) {
        public record SyncFailure(

                Long accountId,
                String accountName,
                String message
            ) {}
}
