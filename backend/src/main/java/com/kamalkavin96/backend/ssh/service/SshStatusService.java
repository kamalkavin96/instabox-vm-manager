package com.kamalkavin96.backend.ssh.service;

import com.kamalkavin96.backend.ssh.connection.SshConnectionRegistry;
import com.kamalkavin96.backend.ssh.dto.response.*;
import com.kamalkavin96.backend.ssh.enums.SshConnectionStatus;
import com.kamalkavin96.backend.ssh.mapper.SshStatusMapper;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class SshStatusService {

    private final SshConnectionRegistry registry;
    private final SshStatusMapper mapper;

    public SshConnectionStatusDto getStatus(String vmId) {

        return mapper.toStatus(
                registry.require(vmId).snapshot()
        );
    }

    public SshConnectionDetailsDto getDetails(String vmId) {

        return mapper.toDetails(
                registry.require(vmId).snapshot()
        );
    }

    public List<SshEventDto> getEvents(String vmId) {

        return registry.require(vmId).events();
    }

    public List<SshConnectionStatusDto> getAllStatuses(
            SshConnectionStatus filter) {

        return registry.findAll().stream()

                .map(connection -> connection.snapshot())

                .map(mapper::toStatus)

                .filter(status ->
                        filter == null
                                || status.status() == filter
                )

                .sorted(
                        Comparator.comparing(
                                SshConnectionStatusDto::vmName
                        )
                )

                .toList();
    }

    public SshSummaryDto getSummary() {

        var statuses = getAllStatuses(null);

        long connected = statuses.stream()

                .filter(SshConnectionStatusDto::connected)

                .count();

        long connecting = statuses.stream()

                .filter(SshConnectionStatusDto::connecting)

                .count();

        long disabled = statuses.stream()

                .filter(status ->
                        status.status()
                                == SshConnectionStatus.DISABLED
                )

                .count();

        long disconnected = statuses.size()

                - connected

                - connecting

                - disabled;

        return new SshSummaryDto(
                statuses.size(),
                connected,
                connecting,
                disconnected,
                disabled
        );
    }
}