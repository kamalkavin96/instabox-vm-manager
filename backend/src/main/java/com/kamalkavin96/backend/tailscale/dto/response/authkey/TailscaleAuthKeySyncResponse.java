package com.kamalkavin96.backend.tailscale.dto.response.authkey;

import java.util.List;

public record TailscaleAuthKeySyncResponse(

        String status,
        int totalAccounts,
        int successfulAccounts,
        int failedAccounts,
        int synchronizedKeys,
        List<SyncFailure> failures
    ) {
        public record SyncFailure(

                Long accountId,
                String accountName,
                String message
            ) {}
}
