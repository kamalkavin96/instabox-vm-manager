package com.kamalkavin96.backend.application.api;

public record JobSchedulerHeartbeatResponse(
        boolean healthy,
        String lastHeartbeatAt,
        String checkedAt
) {}
