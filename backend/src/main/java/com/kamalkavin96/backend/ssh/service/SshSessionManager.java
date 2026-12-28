package com.kamalkavin96.backend.ssh.service;

import com.kamalkavin96.backend.ssh.dto.request.*;
import com.kamalkavin96.backend.ssh.dto.response.*;
import com.kamalkavin96.backend.ssh.enums.SshConnectionStatus;
import com.kamalkavin96.backend.instabox.services.InstaboxSshReconciliationService;
import com.kamalkavin96.backend.ssh.connection.ManagedSshConnection;
import com.kamalkavin96.backend.ssh.exception.VmUnavailableException;
import com.kamalkavin96.backend.ssh.session.SshSessionLease;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.Collection;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class SshSessionManager {
    private final SshRegistrationService registrationService;
    private final SshConnectionService connectionService;
    private final SshCommandService commandService;
    private final SshBulkCommandService bulkCommandService;
    private final SshShellService shellService;
    private final SshStatusService statusService;
    private final InstaboxSshReconciliationService resolver;
    private final SshOnDemandSessionService onDemand;

    public ManagedSshConnection requireInstabox(String vmId) {
        var connection = resolver.find(vmId).orElseThrow(() -> new VmUnavailableException("Instabox SSH configuration unavailable"));
        if (!connection.config().onDemand() || !connection.isEnabled())
            throw new VmUnavailableException("Instabox SSH unavailable");
        return connection;
    }

    public SshSessionLease acquireInstabox(ManagedSshConnection connection) {
        if (!connection.config().onDemand()) throw new VmUnavailableException("Not an Instabox connection");
        return onDemand.acquire(connection);
    }

    public SshSessionLease acquireInstabox(String vmId) {
        return acquireInstabox(requireInstabox(vmId));
    }

    public SshCommandResult executeInstabox(String vmId, SshCommandRequest request) throws IOException {
        return commandService.execute(requireInstabox(vmId), request);
    }


    public SshConnectionStatusDto register(SshConnectionDto config) {
        return registrationService.register(config);
    }

    public SshConnectionStatusDto registerAndConnect(SshConnectionDto config) {
        return registrationService.registerAndConnect(config);
    }

    public List<SshConnectionStatusDto> registerAll(List<SshConnectionDto> configs) {
        return registrationService.registerAll(configs);
    }

    public void remove(String vmId) {
        registrationService.remove(vmId);
    }

    public SshConnectionStatusDto connect(String vmId) {
        return connectionService.connect(vmId);
    }

    public SshConnectionStatusDto reconnect(String vmId) {
        return connectionService.reconnect(vmId);
    }

    public SshConnectionStatusDto disconnect(String vmId) {
        return connectionService.disconnect(vmId);
    }

    public SshCommandResult execute(String vmId, SshCommandRequest request) throws IOException {
        return commandService.execute(vmId, request);
    }

    public Map<String, SshCommandResult> executeOnAll(SshCommandRequest request, Collection<String> vmIds) {
        return bulkCommandService.executeOnAll(request, vmIds);
    }

    public ShellStatusDto getShellStatus(String vmId) {
        return shellService.getStatus(vmId);
    }

    public ShellStatusDto restartShell(String vmId) throws IOException {
        return shellService.restart(vmId);
    }

    public ShellStatusDto closeShell(String vmId) {
        return shellService.close(vmId);
    }

    public SshConnectionStatusDto getStatus(String vmId) {
        return statusService.getStatus(vmId);
    }

    public SshConnectionDetailsDto getDetails(String vmId) {
        return statusService.getDetails(vmId);
    }

    public List<SshEventDto> getEvents(String vmId) {
        return statusService.getEvents(vmId);
    }

    public List<SshConnectionStatusDto> getAllStatuses(SshConnectionStatus filter) {
        return statusService.getAllStatuses(filter);
    }

    public SshSummaryDto getSummary() {
        return statusService.getSummary();
    }
}
