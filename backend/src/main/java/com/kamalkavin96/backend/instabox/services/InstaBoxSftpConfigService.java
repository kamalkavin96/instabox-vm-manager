package com.kamalkavin96.backend.instabox.services;

import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.instabox.client.InstaboxSshApiClient;
import com.kamalkavin96.backend.instabox.dto.client.response.ssh.InstaboxSshTockenResponseDto;
import com.kamalkavin96.backend.instabox.dto.request.sftp.InstaBoxSftpConnectionRequest;
import com.kamalkavin96.backend.instabox.dto.response.sftp.InstaBoxSftpConnectionResponse;
import com.kamalkavin96.backend.instabox.entity.InstaBoxSftpConfigEntity;
import com.kamalkavin96.backend.instabox.entity.InstaBoxSftpDetailsConfigEntity;
import com.kamalkavin96.backend.instabox.entity.InstaboxMachineEntity;
import com.kamalkavin96.backend.instabox.entity.InstaboxOrganizationEntity;
import com.kamalkavin96.backend.instabox.repository.InstaBoxSftpConfigRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxOrganizationRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class InstaBoxSftpConfigService {

    private final InstaBoxSftpConfigRepository repository;
    private final InstaboxSshApiClient instaboxSshApiClient;
    private final InstaboxMachineRepository instaboxMachineRepository;
    private final InstaboxOrganizationRepository instaboxOrganizationRepository;
    private final InstaBoxSftpDetailsConfigService instaBoxSftpDetailsConfigService;

    public InstaBoxSftpConnectionResponse getByMachineId(String machineId) {
        InstaBoxSftpConfigEntity entity = repository.findByMachineId(machineId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "InstaBox SFTP config not found for machine: " + machineId));
        return toResponse(entity);
    }

    public InstaBoxSftpConnectionResponse upsertByMachineId(String machineId, InstaBoxSftpConnectionRequest request) {

        if (request == null || !StringUtils.hasText(request.host()) || !StringUtils.hasText(request.username())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "host and username are required");
        }
        int port = request.port() != null ? request.port() : 2222;
        if (port < 1 || port > 65535) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "port must be between 1 and 65535");
        }

        InstaBoxSftpConfigEntity entity = repository.findByMachineId(machineId)
                .orElseGet(() -> {
                    InstaBoxSftpConfigEntity created = new InstaBoxSftpConfigEntity();
                    created.setMachineId(machineId);
                    return created;
                });

        entity.setHost(request.host().trim());
        entity.setPort(port);
        entity.setUsername(request.username().trim());

        if (StringUtils.hasText(request.secretKey())) {
            entity.setSecretKeyCiphertext(encryptSecret(request.secretKey()));
        }

        return toResponse(repository.save(entity));
    }

    @Transactional
    public InstaBoxSftpConnectionResponse createManagedSftpConfig(
            String machineId) {

        InstaboxMachineEntity machine = findManagedMachine(machineId);

        var activeConfig = instaBoxSftpDetailsConfigService.findActiveByMachineId(machineId);

        if (activeConfig.isPresent()) {

            var config = activeConfig.get();

            if (repository.findByMachineId(machineId).isPresent()) {
                return getByMachineId(machineId);
            }

            return upsertByMachineId(
                    machineId,
                    new InstaBoxSftpConnectionRequest(
                            config.getHost(),
                            config.getPort(),
                            config.getToken(),
                            null));
        }

        if (repository.findByMachineId(machineId).isPresent()) {
            return getByMachineId(machineId);
        }

        String apiKey = getManagedApiKey(machine);

        InstaboxSshTockenResponseDto response = instaboxSshApiClient.issueCloudManagerSftpToken(
                machineId,
                machine.getName(),
                apiKey);

        if (response == null
                || !machineId.equals(response.machineId())
                || !StringUtils.hasText(response.tokenId())
                || !StringUtils.hasText(response.token())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid SFTP token response from Instabox");
        }

        instaBoxSftpDetailsConfigService.addSftpConfigDetails(response);

        InstaBoxSftpConnectionRequest request = new InstaBoxSftpConnectionRequest(
                response.host(),
                response.port(),
                response.token(),
                null);

        return upsertByMachineId(machineId, request);
    }

    @Transactional
    public void deleteManagedSftpConfig(String machineId) {

        InstaboxMachineEntity machine = findManagedMachine(machineId);

        var activeConfig = instaBoxSftpDetailsConfigService.findActiveByMachineId(machineId);

        if (activeConfig.isPresent()) {

            InstaBoxSftpDetailsConfigEntity config = activeConfig.get();

            String apiKey = getManagedApiKey(machine);

            boolean revoked = instaboxSshApiClient.revokeSshToken(
                    machineId,
                    config.getTokenId(),
                    apiKey);

            if (!revoked) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Failed to revoke SFTP token");
            }

            instaBoxSftpDetailsConfigService.markAsRevoked(
                    config.getTokenId());
        }

        repository.findByMachineId(machineId)
                .ifPresent(repository::delete);
    }

    // ###################################################
    // Helper Methods
    // ###################################################

    private InstaBoxSftpConnectionResponse toResponse(InstaBoxSftpConfigEntity e) {
        String cmd = "sftp -P " + e.getPort() + " " + e.getUsername() + "@" + e.getHost();
        return new InstaBoxSftpConnectionResponse(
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

        return instaboxMachineRepository.findByMachineId(machineId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Machine not found: " + machineId));
    }

    private String getManagedApiKey(InstaboxMachineEntity machine) {

        InstaboxOrganizationEntity organization = instaboxOrganizationRepository
                .findByOrganizationId(machine.getOrganizationId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Organization not found"));

        return organization.getApiKey();
    }

}
