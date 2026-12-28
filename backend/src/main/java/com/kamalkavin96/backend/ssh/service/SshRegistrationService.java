package com.kamalkavin96.backend.ssh.service;

import com.kamalkavin96.backend.ssh.connection.SshConnectionRegistry;
import com.kamalkavin96.backend.ssh.dto.request.SshConnectionDto;
import com.kamalkavin96.backend.ssh.dto.response.SshConnectionStatusDto;
import com.kamalkavin96.backend.ssh.mapper.SshConfigurationMapper;
import com.kamalkavin96.backend.ssh.mapper.SshStatusMapper;
import com.kamalkavin96.backend.ssh.util.SshResourceUtils;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class SshRegistrationService {
    private final SshConnectionRegistry registry;
    private final SshConfigurationMapper configurationMapper;
    private final SshStatusMapper statusMapper;
    private final SshConnectionService connectionService;
    private final SshOnDemandSessionService onDemand;

    public SshConnectionStatusDto register(SshConnectionDto dto) {
        var config = configurationMapper.toConfig(dto);
        var connection = registry.register(config);
        return statusMapper.toStatus(connection.snapshot());
    }

    public SshConnectionStatusDto registerAndConnect(SshConnectionDto dto) {
        var config = configurationMapper.toConfig(dto);
        var connection = registry.register(config);
        if (config.enabled()) {
            if (config.onDemand()) {
                try (var lease = onDemand.acquire(connection)) { /* explicit test, never retain */ }
            } else connectionService.schedule(connection);
        }
        return statusMapper.toStatus(connection.snapshot());
    }

    public List<SshConnectionStatusDto> registerAll(List<SshConnectionDto> dtos) {
        var configs = dtos.stream().map(configurationMapper::toConfig).toList();
        var connections = registry.registerAll(configs);
        connections.forEach(connection -> {
            if (connection.config().enabled() && !connection.config().onDemand()) {
                connectionService.schedule(connection);
            }
        });
        return connections.stream().map(connection -> statusMapper.toStatus(connection.snapshot())).toList();
    }

    public void remove(String vmId) {
        var connection = registry.remove(vmId);
        var previous = connection.detach(true, true);
        SshResourceUtils.closeQuietly(previous);
    }
}
