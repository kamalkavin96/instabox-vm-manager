package com.kamalkavin96.backend.ssh.mapper;

import com.kamalkavin96.backend.ssh.dto.request.SshConnectionDto;
import com.kamalkavin96.backend.ssh.model.*;
import com.kamalkavin96.backend.ssh.validator.SshConfigurationValidator;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class SshConfigurationMapper {

    private final SshConfigurationValidator validator;

    public SshConnectionConfig toConfig(SshConnectionDto dto) {

        validator.validate(dto);

        log.debug(
                "Mapping SSH configuration: vmId={}, authType={}, hostKeyMode={}",
                dto.getVmId(),
                dto.getAuthType(),
                dto.getHostKeyVerification()
        );

        return new SshConnectionConfig(
                dto.getVmId(),
                dto.getVmName(),
                dto.getHost(),
                dto.getPort(),
                dto.getUsername(),
                dto.isEnabled(),
                authentication(dto),
                hostKey(dto),
                timeout(dto),
                retry(dto),
                shell(dto),
                metadata(dto)
        );
    }

    private SshAuthenticationConfig authentication(
            SshConnectionDto dto) {

        return new SshAuthenticationConfig(
                dto.getAuthType(),
                dto.getPassword(),
                dto.getPrivateKeyPath(),
                dto.getPrivateKeyContent(),
                dto.getPassphrase()
        );
    }

    private SshHostKeyConfig hostKey(
            SshConnectionDto dto) {

        return switch (dto.getHostKeyVerification()) {

            case KNOWN_HOSTS -> new SshHostKeyConfig(
                    dto.getHostKeyVerification(),
                    dto.getKnownHostsPath(),
                    null
            );

            case FINGERPRINT -> new SshHostKeyConfig(
                    dto.getHostKeyVerification(),
                    null,
                    dto.getHostKeyFingerprint()
            );

            case INSECURE -> new SshHostKeyConfig(
                    dto.getHostKeyVerification(),
                    null,
                    null
            );
        };
    }

    private SshTimeoutConfig timeout(
            SshConnectionDto dto) {

        return new SshTimeoutConfig(
                dto.getConnectTimeoutMs(),
                dto.getSocketTimeoutMs(),
                dto.getCommandTimeoutMs(),
                dto.getKeepAliveIntervalSeconds()
        );
    }

    private SshRetryConfig retry(
            SshConnectionDto dto) {

        return new SshRetryConfig(
                dto.isAutoReconnect(),
                dto.getMaxRetryAttempts(),
                dto.getInitialRetryDelayMs(),
                dto.getMaxRetryDelayMs()
        );
    }

    private SshShellConfig shell(
            SshConnectionDto dto) {

        return new SshShellConfig(
                dto.isPersistentShell(),
                dto.getTerminalType(),
                dto.getTerminalColumns(),
                dto.getTerminalRows(),
                dto.getMaxOutputBytes()
        );
    }

    private SshMachineMetadata metadata(
            SshConnectionDto dto) {

        return new SshMachineMetadata(
                dto.getDescription(),
                dto.getProvider(),
                dto.getOrganizationId(),
                dto.getEnvironment(),
                dto.getRegion(),
                dto.getOperatingSystem(),
                dto.getPrivateIp(),
                dto.getPublicIp(),
                dto.getTags(),
                dto.getMetadata()
        );
    }
}