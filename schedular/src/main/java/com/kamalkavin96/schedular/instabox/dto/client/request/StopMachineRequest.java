package com.kamalkavin96.schedular.instabox.dto.client.request;

public record StopMachineRequest(

        Integer timeoutSeconds,
        Boolean now
    ) {
        public StopMachineRequest {
            timeoutSeconds = timeoutSeconds != null ? timeoutSeconds : 30;
            now = Boolean.TRUE.equals(now);
        }
}
