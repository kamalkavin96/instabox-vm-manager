package com.kamalkavin96.backend.instabox.services;

import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.instabox.dto.request.sftp.InstaBoxSftpConnectionRequest;
import com.kamalkavin96.backend.instabox.dto.response.sftp.InstaBoxSftpConnectionResponse;
import com.kamalkavin96.backend.instabox.entity.InstaBoxSftpConfigEntity;
import com.kamalkavin96.backend.instabox.repository.InstaBoxSftpConfigRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class InstaBoxSftpConfigService {

    private final InstaBoxSftpConfigRepository repository;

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

}
