package com.kamalkavin96.backend.dto.instabox.client;

public record StopMachineRequest(
        Integer timeoutSeconds,
        Boolean now) {

    public StopMachineRequest {
        timeoutSeconds = timeoutSeconds != null ? timeoutSeconds : 30;
        now = Boolean.TRUE.equals(now);
    }
}