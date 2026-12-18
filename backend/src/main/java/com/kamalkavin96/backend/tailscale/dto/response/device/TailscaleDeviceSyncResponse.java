package com.kamalkavin96.backend.tailscale.dto.response.device;

import java.util.List;

public record TailscaleDeviceSyncResponse(

        String status,
        int totalAccounts,
        int successfulAccounts,
        int failedAccounts,
        int synchronizedDevices,
        List<SyncFailure> failures
    ) {
        public record SyncFailure(

                Long accountId,
                String accountName,
                String message
            ) {}
}
