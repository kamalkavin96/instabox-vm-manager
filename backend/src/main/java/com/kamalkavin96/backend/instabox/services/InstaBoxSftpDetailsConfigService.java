package com.kamalkavin96.backend.instabox.services;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.instabox.dto.client.response.ssh.InstaboxSshTockenResponseDto;
import com.kamalkavin96.backend.instabox.entity.InstaBoxSftpDetailsConfigEntity;
import com.kamalkavin96.backend.instabox.repository.InstaBoxSftpDetailsConfigRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class InstaBoxSftpDetailsConfigService {

    private final InstaBoxSftpDetailsConfigRepository instaBoxSftpDetailsConfigRepository;

    public InstaBoxSftpDetailsConfigEntity addSftpConfigDetails(
            InstaBoxSftpDetailsConfigEntity config) {

        return instaBoxSftpDetailsConfigRepository.save(config);
    }

    public InstaBoxSftpDetailsConfigEntity findByToken(String token) {

        return instaBoxSftpDetailsConfigRepository.findByToken(token)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Sftp details not found"));
    }

    public InstaBoxSftpDetailsConfigEntity findByTokenId(String tokenId) {

        return instaBoxSftpDetailsConfigRepository.findByTokenId(tokenId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Sftp details not found for token ID: " + tokenId));
    }

    public InstaBoxSftpDetailsConfigEntity findByMachineId(String machineId) {

        return instaBoxSftpDetailsConfigRepository.findByMachineId(machineId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Sftp details not found for machine ID: " + machineId));
    }

    public Long deleteSftpConfigDetails(String tokenId) {

        return instaBoxSftpDetailsConfigRepository.deleteByTokenId(tokenId);
    }

    public InstaBoxSftpDetailsConfigEntity addSftpConfigDetails(InstaboxSshTockenResponseDto response) {

        InstaBoxSftpDetailsConfigEntity config = new InstaBoxSftpDetailsConfigEntity();
        config.setTokenId(response.tokenId());
        config.setMachineId(response.machineId());
        config.setHost(response.host());
        config.setPort(response.port());
        config.setTokenName(response.name());
        config.setToken(response.token());
        config.setCommand(response.command());
        config.setMoshCommand(response.moshCommand());
        config.setHostKeyFingerprint(response.hostKeyFingerprint());
        config.setBackground(Boolean.TRUE.equals(response.background()));
        config.setBackgroundActive(Boolean.TRUE.equals(response.backgroundActive()));
        config.setRevoked(false);
        config.setRevokedAt(null);

        return addSftpConfigDetails(config);
    }

    public Optional<InstaBoxSftpDetailsConfigEntity> findActiveByMachineId(String machineId) {
        return instaBoxSftpDetailsConfigRepository.findByMachineIdAndRevokedFalse(machineId);
    }

    public List<InstaBoxSftpDetailsConfigEntity> findAllByMachineId(String machineId) {
        return instaBoxSftpDetailsConfigRepository.findAllByMachineId(machineId);
    }

    public boolean existsActiveByMachineId(String machineId) {
        return instaBoxSftpDetailsConfigRepository.existsByMachineIdAndRevokedFalse(machineId);
    }

    @Transactional
    public InstaBoxSftpDetailsConfigEntity markAsRevoked(String tokenId) {

        InstaBoxSftpDetailsConfigEntity config = findByTokenId(tokenId);

        if (Boolean.TRUE.equals(config.getRevoked())) {
            return config;
        }

        config.setRevoked(true);
        config.setRevokedAt(Instant.now());
        config.setBackgroundActive(false);

        config.setToken("");
        config.setCommand(null);
        config.setMoshCommand(null);

        return instaBoxSftpDetailsConfigRepository.save(config);
    }
}