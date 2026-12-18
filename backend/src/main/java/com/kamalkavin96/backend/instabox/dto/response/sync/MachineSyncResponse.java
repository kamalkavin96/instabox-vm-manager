package com.kamalkavin96.backend.instabox.dto.response.sync;

/**
 * Internal summary of machine port synchronization.
 *
 * Used for synchronization tracking and logging.
 * Not required as a public controller response.
 */
public record MachineSyncResponse(

        String machineId,
        int portsInserted,
        int portsUpdated,
        int portsDeleted,
        int totalPorts
    ) {}
