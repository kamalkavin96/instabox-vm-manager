package com.kamalkavin96.backend.tailscale.dto.response.dns;

import java.util.List;

public record TailscaleDnsSyncResponse(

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
