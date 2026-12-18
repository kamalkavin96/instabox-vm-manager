package com.kamalkavin96.backend.ssh.model;

public record SshRetryConfig(

        boolean autoReconnect,
        int maxRetryAttempts,
        long initialRetryDelayMs,
        long maxRetryDelayMs
    ) {
        public boolean canRetry(int completedRetries) {
            return autoReconnect
                    && completedRetries >= 0
                    && (maxRetryAttempts == -1 || completedRetries < maxRetryAttempts);
        }
}
