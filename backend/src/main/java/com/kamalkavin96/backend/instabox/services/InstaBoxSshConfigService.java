package com.kamalkavin96.backend.instabox.services;

import com.kamalkavin96.backend.instabox.client.InstaboxSshApiClient;
import com.kamalkavin96.backend.instabox.dto.client.response.ssh.InstaboxSshTockenResponseDto;
import com.kamalkavin96.backend.instabox.dto.request.ssh.InstaBoxSshConnectionRequest;
import com.kamalkavin96.backend.instabox.dto.response.ssh.InstaBoxSshConnectionResponse;
import com.kamalkavin96.backend.instabox.entity.InstaBoxSshConfigEntity;
import com.kamalkavin96.backend.instabox.entity.InstaBoxSshDetailsConfigEntity;
import com.kamalkavin96.backend.instabox.entity.InstaboxMachineEntity;
import com.kamalkavin96.backend.instabox.entity.InstaboxOrganizationEntity;
import com.kamalkavin96.backend.instabox.repository.InstaBoxSshConfigRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxOrganizationRepository;

import lombok.RequiredArgsConstructor;

import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpStatus;
import org.springframework.context.ApplicationEventPublisher;
import java.util.Objects;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class InstaBoxSshConfigService {
    private final InstaBoxSshConfigRepository instaBoxSshConfigRepository;
    private final InstaboxSshApiClient instaboxSshApiClient;
    private final InstaboxMachineRepository instaboxMachineRepository;
    private final InstaboxOrganizationRepository instaboxOrganizationRepository;
    private final InstaBoxSshDetailsConfigService instaBoxSshDetailsConfigService;
    private final ApplicationEventPublisher events;

    public @Nullable InstaBoxSshConnectionResponse getByMachineId(String machineId) {
        InstaBoxSshConfigEntity entity =
                instaBoxSshConfigRepository
                        .findByMachineId(machineId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "InstaBox SSH config not found for machine: " + machineId));
        return toResponse(entity);
    }

    @Transactional
    public InstaBoxSshConnectionResponse upsertByMachineId(String machineId, InstaBoxSshConnectionRequest request) {
        if (request == null || !StringUtils.hasText(request.host()) || !StringUtils.hasText(request.username())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "host and username are required");
        }
        int port = request.port() != null ? request.port() : 2222;
        if (port < 1 || port > 65535) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "port must be between 1 and 65535");
        }
        InstaBoxSshConfigEntity entity =
                instaBoxSshConfigRepository
                        .findByMachineId(machineId)
                        .orElseGet(() -> {
                            InstaBoxSshConfigEntity created = new InstaBoxSshConfigEntity();
                            created.setMachineId(machineId);
                            return created;
                        });
        boolean changed = !Objects.equals(entity.getHost(), request.host().trim())
                || !Objects.equals(entity.getPort(), port)
                || !Objects.equals(entity.getUsername(), request.username().trim())
                || (StringUtils.hasText(request.secretKey())
                    && !Objects.equals(entity.getSecretKeyCiphertext(), request.secretKey()));
        entity.setHost(request.host().trim());
        entity.setPort(port);
        entity.setUsername(request.username().trim());
        if (StringUtils.hasText(request.secretKey())) {
            entity.setSecretKeyCiphertext(encryptSecret(request.secretKey()));
        }
        var saved = instaBoxSshConfigRepository.save(entity);
        if (changed) events.publishEvent(new InstaboxSshConfigChanged(machineId, false));
        return toResponse(saved);
    }

    @Transactional
    public InstaBoxSshConnectionResponse createManagedSshConfig(String machineId) {
        InstaboxMachineEntity machine = findManagedMachine(machineId);
        var activeConfig = instaBoxSshDetailsConfigService.findActiveByMachineId(machineId);
        if (activeConfig.isPresent()) {
            var config = activeConfig.get();
            if (instaBoxSshConfigRepository.findByMachineId(machineId).isPresent()) {
                return getByMachineId(machineId);
            }
            return upsertByMachineId(
                    machineId,
                    new InstaBoxSshConnectionRequest(config.getHost(), config.getPort(), config.getToken(), null));
        }
        if (instaBoxSshConfigRepository.findByMachineId(machineId).isPresent()) {
            return getByMachineId(machineId);
        }
        String apiKey = getManagedApiKey(machine);
        InstaboxSshTockenResponseDto response =
                instaboxSshApiClient.issueCloudManagerSshToken(machineId, machine.getName(), apiKey);
        if (response == null
                || !machineId.equals(response.machineId())
                || !StringUtils.hasText(response.tokenId())
                || !StringUtils.hasText(response.token())) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Invalid SSH token response from Instabox");
        }
        instaBoxSshDetailsConfigService.addSshConfigDetails(response);
        InstaBoxSshConnectionRequest request =
                new InstaBoxSshConnectionRequest(response.host(), response.port(), response.token(), null);
        return upsertByMachineId(machineId, request);
    }

    @Transactional
    public void deleteManagedSshConfig(String machineId) {
        InstaboxMachineEntity machine = findManagedMachine(machineId);
        var activeConfig = instaBoxSshDetailsConfigService.findActiveByMachineId(machineId);
        if (activeConfig.isPresent()) {
            System.out.println("***************inside********************");
            InstaBoxSshDetailsConfigEntity config = activeConfig.get();
            String apiKey = getManagedApiKey(machine);
            boolean revoked = instaboxSshApiClient.revokeSshToken(machineId, config.getTokenId(), apiKey);
            if (!revoked) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to revoke SSH token");
            }
            instaBoxSshDetailsConfigService.markAsRevoked(config.getTokenId());
        }
        instaBoxSshConfigRepository.findByMachineId(machineId).ifPresent(instaBoxSshConfigRepository::delete);
        events.publishEvent(new InstaboxSshConfigChanged(machineId, true));
    }

    // ###################################################
    // Helper Methods
    // ###################################################
    private InstaBoxSshConnectionResponse toResponse(InstaBoxSshConfigEntity e) {
        String cmd = "ssh -p " + e.getPort() + " " + e.getUsername() + "@" + e.getHost();
        return new InstaBoxSshConnectionResponse(
                e.getId(),
                e.getMachineId(),
                e.getHost(),
                e.getPort(),
                e.getUsername(),
                StringUtils.hasText(e.getSecretKeyCiphertext()),
                cmd,
                e.getLastConnectedAt(),
                e.getLastConnectionStatus(),
                e.getCreatedAt(),
                e.getUpdatedAt());
    }

    private String encryptSecret(String raw) {
        // TODO: Plug in AES/KMS encryption before saving
        return raw;
    }

    private InstaboxMachineEntity findManagedMachine(String machineId) {
        return instaboxMachineRepository
                .findByMachineId(machineId)
                .orElseThrow(
                        () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Machine not found: " + machineId));
    }

    private String getManagedApiKey(InstaboxMachineEntity machine) {
        InstaboxOrganizationEntity organization =
                instaboxOrganizationRepository
                        .findByOrganizationId(machine.getOrganizationId())
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Organization not found"));
        return organization.getApiKey();
    }
}
