package com.kamalkavin96.backend.ssh.mapper;

import com.kamalkavin96.backend.ssh.dto.response.*;
import com.kamalkavin96.backend.ssh.enums.SshConnectionStatus;
import com.kamalkavin96.backend.ssh.model.SshConnectionSnapshot;

import org.springframework.stereotype.Component;

@Component
public class SshStatusMapper {

    public SshConnectionStatusDto toStatus(
            SshConnectionSnapshot snapshot) {

        var config = snapshot.config();

        return SshConnectionStatusDto.builder()

                .vmId(config.vmId())
                .vmName(config.vmName())
                .host(config.host())
                .port(config.port())
                .username(config.username())

                .provider(config.metadata().provider())
                .environment(config.metadata().environment())

                .status(snapshot.status())

                .connected(
                        snapshot.status()
                                == SshConnectionStatus.CONNECTED
                )

                .connecting(snapshot.connecting())
                .shellOpen(snapshot.shellOpen())

                .retryAttempts(snapshot.retryAttempts())

                .lastError(snapshot.lastError())
                .lastErrorAt(snapshot.lastErrorAt())

                .connectedAt(snapshot.connectedAt())
                .lastDisconnectedAt(
                        snapshot.lastDisconnectedAt()
                )

                .nextRetryAt(snapshot.nextRetryAt())

                .build();
    }

    public SshConnectionDetailsDto toDetails(
            SshConnectionSnapshot snapshot) {

        var config = snapshot.config();
        var metadata = config.metadata();

        return SshConnectionDetailsDto.builder()

                .status(toStatus(snapshot))

                .description(metadata.description())
                .region(metadata.region())
                .operatingSystem(metadata.operatingSystem())
                .privateIp(metadata.privateIp())
                .publicIp(metadata.publicIp())
                .tags(metadata.tags())
                .metadata(metadata.metadata())

                .settings(
                        SshConnectionDetailsDto.Settings.builder()

                                .authType(
                                        config.authentication().type()
                                )

                                .hostKeyVerification(
                                        config.hostKey().verificationType()
                                )

                                .connectTimeoutMs(
                                        config.timeout().connectTimeoutMs()
                                )

                                .socketTimeoutMs(
                                        config.timeout().socketTimeoutMs()
                                )

                                .commandTimeoutMs(
                                        config.timeout().commandTimeoutMs()
                                )

                                .keepAliveIntervalSeconds(
                                        config.timeout()
                                                .keepAliveIntervalSeconds()
                                )

                                .autoReconnect(
                                        config.retry().autoReconnect()
                                )

                                .maxRetryAttempts(
                                        config.retry().maxRetryAttempts()
                                )

                                .initialRetryDelayMs(
                                        config.retry().initialRetryDelayMs()
                                )

                                .maxRetryDelayMs(
                                        config.retry().maxRetryDelayMs()
                                )

                                .persistentShell(
                                        config.shell().persistentShell()
                                )

                                .terminalType(
                                        config.shell().terminalType()
                                )

                                .terminalColumns(
                                        config.shell().terminalColumns()
                                )

                                .terminalRows(
                                        config.shell().terminalRows()
                                )

                                .maxOutputBytes(
                                        config.shell().maxOutputBytes()
                                )

                                .build()
                )

                .build();
    }

    public ShellStatusDto toShellStatus(
            SshConnectionSnapshot snapshot) {

        var config = snapshot.config();

        return new ShellStatusDto(
                config.vmId(),
                config.shell().persistentShell(),
                snapshot.shellOpen(),
                config.shell().terminalType(),
                config.shell().terminalColumns(),
                config.shell().terminalRows()
        );
    }
}