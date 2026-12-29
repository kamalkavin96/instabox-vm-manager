package com.kamalkavin96.backend.instabox.services;

import com.kamalkavin96.backend.instabox.client.InstaboxPortsApiClient;
import com.kamalkavin96.backend.instabox.client.InstaboxMachinesApiClient;
import com.kamalkavin96.backend.instabox.ports.cleanup.*;
import com.kamalkavin96.backend.instabox.dto.client.request.AddMachinePortRequest;
import com.kamalkavin96.backend.instabox.dto.client.response.ports.InstaboxPortListResponseDto.Port;
import com.kamalkavin96.backend.instabox.dto.response.port.InstaboxPortsResponseDto;
import com.kamalkavin96.backend.instabox.dto.response.sync.MachineSyncResponse;
import com.kamalkavin96.backend.instabox.entity.InstaboxMachineEntity;
import com.kamalkavin96.backend.instabox.entity.InstaboxOrganizationEntity;
import com.kamalkavin96.backend.instabox.entity.InstaboxPortsEntity;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxOrganizationRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxPortsRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Remote Instabox ports are authoritative; the database is a local inventory. */
@Service
@RequiredArgsConstructor
@Slf4j
public class InstaboxPortService {
    private final InstaboxPortsRepository instaboxPortsRepository;
    private final InstaboxMachineRepository instaboxMachineRepository;
    private final InstaboxOrganizationRepository instaboxOrganizationRepository;
    private final InstaboxPortsApiClient instaboxPortsApiClient;
    private final ObjectMapper objectMapper;
    private final InstaboxMachinesApiClient instaboxMachinesApiClient;
    private final UnusedPortProbe unusedPortProbe;
    private final PortCleanupReview portCleanupReview;

    public List<InstaboxPortsResponseDto> getAllmachinePorts() {
        return instaboxPortsRepository.findAllMachinesPorts();
    }

    public List<InstaboxPortsEntity> getAllPortByMachineId(String machineId) {
        return instaboxPortsRepository.findAllByMachineId(machineId);
    }

    @Transactional
    public InstaboxPortsEntity addMachinePort(String machineId, AddMachinePortRequest request) {
        validateRequest(request, true);
        String apiKey = apiKeyFor(lockMachine(machineId));
        List<Port> remote = readRemotePorts(machineId, apiKey);
        if (remote.stream().anyMatch(port -> port.portNumber().longValue() == request.getPort())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This port is already published on the selected machine");
        }
        if (remote.size() >= 16) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This machine already has 16 published ports");
        }
        // New ports use Instabox's documented public default. Do not rotate a token.
        request.setRotateToken(false);
        JsonNode response = instaboxPortsApiClient.addMachinePort(machineId, apiKey, request);
        return savePublishedPort(machineId, request.getPort(), remote, response);
    }

    @Transactional
    public InstaboxPortsEntity renameMachinePort(String machineId, AddMachinePortRequest request) {
        validateRequest(request, false);
        String apiKey = apiKeyFor(lockMachine(machineId));
        List<Port> remote = readRemotePorts(machineId, apiKey);
        if (remote.stream().noneMatch(port -> port.portNumber().longValue() == request.getPort())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Port is no longer published; synchronize the machine");
        }
        // Preserve access mode by not supplying the access field to the publish API.
        JsonNode response = instaboxPortsApiClient.renameMachinePort(machineId, apiKey, request);
        return savePublishedPort(machineId, request.getPort(), remote, response);
    }

    /**
     * Local cascade cleanup only. Deleting an organization or machine inventory
     * must not revoke its remote links.
     */
    @Transactional
    public int deleteByMachineIds(List<String> machineIds) {
        if (machineIds == null || machineIds.isEmpty()) return 0;
        machineIds.stream().distinct().sorted()
                .forEach(instaboxMachineRepository::findForPortUpdate);
        int deleted = instaboxPortsRepository.deleteAllByMachineIds(machineIds);
        log.info("Deleted {} local port records for {} machines", deleted, machineIds.size());
        return deleted;
    }

    /**
     * The public controller accepts a port ID (our existing contract), whereas
     * InstaBox's DELETE endpoint accepts the numeric TCP port. Resolve it from
     * the current remote inventory to avoid deleting an unrelated/stale row.
     */
    @Transactional
    public void deletePort(String machineId, String portId) {
        if (portId == null || portId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Port ID is required");
        }
        String apiKey = apiKeyFor(lockMachine(machineId));
        List<Port> remote = readRemotePorts(machineId, apiKey);
        Port target = remote.stream()
                .filter(port -> portId.equals(port.portId()))
                .findFirst().orElse(null);
        if (target != null) {
            // Never delete the database row if the provider rejects DELETE.
            instaboxPortsApiClient.removeMachinePort(machineId, target.portNumber().longValue(), apiKey);
            remote.remove(target);
        }
        // An already absent ID is a successful no-op. Reconcile stale rows, but
        // do not unpublish a different port that now uses the same number.
        reconcile(machineId, remote);
        log.info("Port removal reconciled: machine={}, portId={}", machineId, portId);
    }

    /**
     * Conditional cleanup only. The checked provider identity, live machine
     * readiness, and a fresh exact 502 probe are all required under the
     * same machine lock used by normal add/rename/delete/sync.
     */
    @Transactional
    public PortCleanupResult deleteUnusedPort(String machineId, String portId, String reviewToken) {
        var machine = lockMachine(machineId);
        // Fail fast on an expired receipt or a locally changed port.
        var local = instaboxPortsRepository.findAllByMachineId(machineId).stream()
                .filter(p -> portId.equals(p.getPortId())).findFirst().orElse(null);
        if (local == null || !portCleanupReview.valid(PortCleanupIdentities.local(local), reviewToken))
            return PortCleanupResult.of("SKIPPED", null, "The port changed, disappeared or its scan receipt expired. Scan again.");
        String apiKey = apiKeyFor(machine);
        var live = instaboxMachinesApiClient.getMachineDetails(machineId, apiKey);
        if (live == null || !machineId.equals(live.machineId())
                || (live.orgId() != null && !live.orgId().equals(machine.getOrganizationId()))
                || (live.revision() != null && machine.getRevision() != null && live.revision() < machine.getRevision())
                || !PortCleanupPolicy.ready(live.state(), live.desiredState(), live.runtime() == null ? null : live.runtime().ready()))
            return PortCleanupResult.of("SKIPPED", null, "Provider machine state is not stable/running. Retained.");
        List<Port> remote = readRemotePorts(machineId, apiKey);
        Port target = remote.stream().filter(p -> portId.equals(p.portId())).findFirst().orElse(null);
        if (target == null) {
            reconcile(machineId, remote);
            return PortCleanupResult.of("SKIPPED", null, "Provider port ID is already absent. No port was unpublished.");
        }
        var identity = PortCleanupIdentities.remote(machineId, target);
        if (!portCleanupReview.valid(identity, reviewToken))
            return PortCleanupResult.of("SKIPPED", null, "Provider identity differs from the reviewed port. Retained.");
        var result = unusedPortProbe.check(identity);
        if (!result.candidate())
            return PortCleanupResult.of("SKIPPED", result.status(), "Recheck: " + result.message());
        // Recheck identity after the network probe to avoid deleting a
        // replaced mapping by numeric port. External provider changes cannot
        // be made fully atomic with DELETE, so always retain on uncertainty.
        long probedAt = System.nanoTime();
        List<Port> latest = readRemotePorts(machineId, apiKey);
        Port current = latest.stream().filter(p -> portId.equals(p.portId())).findFirst().orElse(null);
        if (current == null || !portCleanupReview.valid(PortCleanupIdentities.remote(machineId, current), reviewToken))
            return PortCleanupResult.of("SKIPPED", null, "Port changed while rechecking. Retained.");
        // A slow provider read must not turn a fresh 502 into stale evidence.
        if (System.nanoTime() - probedAt > java.util.concurrent.TimeUnit.SECONDS.toNanos(5))
            return PortCleanupResult.of("SKIPPED", null, "Provider identity recheck took too long. Scan again.");
        instaboxPortsApiClient.removeMachinePort(machineId, current.portNumber().longValue(), apiKey);
        latest.remove(current);
        reconcile(machineId, latest);
        return PortCleanupResult.of("DELETED", 502, "Provider accepted removal; inventory reconciled.");
    }

    @Transactional
    public MachineSyncResponse syncPorts(String machineId, String apiKey) {
        lockMachine(machineId);
        return reconcile(machineId, readRemotePorts(machineId, apiKey));
    }

    private InstaboxMachineEntity lockMachine(String machineId) {
        return instaboxMachineRepository.findForPortUpdate(machineId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Machine not found: " + machineId));
    }

    private String apiKeyFor(InstaboxMachineEntity machine) {
        InstaboxOrganizationEntity organization = instaboxOrganizationRepository
                .findByOrganizationId(machine.getOrganizationId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Owning organization not found"));
        String key = organization.getApiKey();
        if (key == null || key.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Owning organization has no Instabox API key");
        }
        return key;
    }

    private static void validateRequest(AddMachinePortRequest request, boolean create) {
        if (request == null || request.getPort() == null
                || request.getPort() < 1024 || request.getPort() > 65535) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Port must be between 1024 and 65535");
        }
        if (create && (request.getPort() == 5901 || request.getPort() == 6768)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Port is reserved by Instabox");
        }
        if (request.getName() == null || request.getName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Port name is required");
        }
        request.setName(request.getName().trim());
    }

    private List<Port> readRemotePorts(String machineId, String apiKey) {
        var response = instaboxPortsApiClient.getSandboxPorts(machineId, apiKey);
        if (response == null || response.ports() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Invalid remote port list");
        }
        List<Port> ports = new ArrayList<>(response.ports());
        validateRemotePorts(machineId, ports);
        return ports;
    }

    private static void validateRemotePorts(String machineId, List<Port> ports) {
        Set<String> ids = new HashSet<>();
        Set<Integer> numbers = new HashSet<>();
        for (Port port : ports) {
            if (port == null || port.portId() == null || port.portId().isBlank()
                    || !ids.add(port.portId())
                    || port.portNumber() == null || port.portNumber() < 1 || port.portNumber() > 65535
                    || !numbers.add(port.portNumber())
                    || (port.machineId() != null && !machineId.equals(port.machineId()))) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Invalid remote port identity");
            }
        }
    }

    private InstaboxPortsEntity savePublishedPort(String machineId, long portNumber, List<Port> previous, JsonNode response) {
        Port published;
        try {
            published = response == null ? null : objectMapper.treeToValue(response, Port.class);
            if (published == null || published.portNumber() == null
                    || published.portNumber().longValue() != portNumber) {
                throw new IllegalArgumentException("Unexpected published port");
            }
            validateRemotePorts(machineId, List.of(published));
            previous.removeIf(port -> port.portNumber().longValue() == portNumber);
            previous.add(published);
            validateRemotePorts(machineId, previous);
        } catch (RuntimeException exception) {
            // The remote command may already have succeeded. Do not silently
            // retry publishing; the next regular synchronization can recover.
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Instabox accepted the request but returned unexpected port metadata; synchronize the machine before retrying");
        }
        reconcile(machineId, previous);
        return instaboxPortsRepository.findAllByMachineId(machineId).stream()
                .filter(port -> published.portId().equals(port.getPortId()))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                        "Port was published but inventory could not be read; synchronize the machine"));
    }

    private MachineSyncResponse reconcile(String machineId, List<Port> remote) {
        validateRemotePorts(machineId, remote);
        List<InstaboxPortsEntity> local = instaboxPortsRepository.findAllByMachineId(machineId);
        Map<String, InstaboxPortsEntity> existing = local.stream()
                .collect(Collectors.toMap(InstaboxPortsEntity::getPortId, Function.identity()));
        Set<String> remoteIds = remote.stream().map(Port::portId).collect(Collectors.toSet());
        List<InstaboxPortsEntity> stale = local.stream()
                .filter(port -> !remoteIds.contains(port.getPortId())).toList();
        if (!stale.isEmpty()) instaboxPortsRepository.deleteAll(stale);

        int inserted = 0;
        int updated = 0;
        for (Port port : remote) {
            InstaboxPortsEntity entity = existing.get(port.portId());
            if (entity == null) {
                entity = new InstaboxPortsEntity();
                inserted++;
            } else {
                updated++;
            }
            entity.setMachineId(machineId);
            entity.setPortId(port.portId());
            entity.setPortNumber(port.portNumber());
            entity.setPortName(port.portName());
            entity.setProtocol(port.protocol());
            entity.setUrl(port.url());
            entity.setCreatedAt(port.createdAt());
            entity.setExpiresAt(port.expiresAt());
            entity.setAccess(port.access());
            instaboxPortsRepository.save(entity);
        }
        log.info("Ports reconciled: machine={}, inserted={}, updated={}, deleted={}, total={}",
                machineId, inserted, updated, stale.size(), remote.size());
        return new MachineSyncResponse(machineId, inserted, updated, stale.size(), remote.size());
    }
}
