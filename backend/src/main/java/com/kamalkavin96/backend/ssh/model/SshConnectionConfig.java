package com.kamalkavin96.backend.ssh.model;

public record SshConnectionConfig(

        String vmId,
        String vmName,
        String host,
        int port,
        String username,
        boolean enabled,
        SshAuthenticationConfig authentication,
        SshHostKeyConfig hostKey,
        SshTimeoutConfig timeout,
        SshRetryConfig retry,
        SshShellConfig shell,
        SshMachineMetadata metadata
    ) {
        /** Instabox connections are never retained without an active operation. */
        public boolean onDemand() {
            return metadata != null && "INSTABOX".equalsIgnoreCase(metadata.provider());
        }

        @Override
        public String toString() {
            return "SshConnectionConfig[vmId=" + vmId + ", host=" + host + ", port=" + port + ", enabled=" + enabled + "]";
        }
}
