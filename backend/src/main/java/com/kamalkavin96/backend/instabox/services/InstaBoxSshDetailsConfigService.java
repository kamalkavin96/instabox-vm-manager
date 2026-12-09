package com.kamalkavin96.backend.instabox.services;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.instabox.dto.client.response.ssh.InstaboxSshTockenResponseDto;
import com.kamalkavin96.backend.instabox.entity.InstaBoxSshDetailsConfigEntity;
import com.kamalkavin96.backend.instabox.repository.InstaBoxSshDetailsConfigRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class InstaBoxSshDetailsConfigService {

    private final InstaBoxSshDetailsConfigRepository instaBoxSshDetailsConfigRepository;

    public InstaBoxSshDetailsConfigEntity addSshConfigDetails(
            InstaBoxSshDetailsConfigEntity config) {

        return instaBoxSshDetailsConfigRepository.save(config);
    }

    public InstaBoxSshDetailsConfigEntity findByToken(String token) {

        return instaBoxSshDetailsConfigRepository.findByToken(token)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "SSH details not found"));
    }

    public InstaBoxSshDetailsConfigEntity findByTokenId(String tokenId) {

        return instaBoxSshDetailsConfigRepository.findByTokenId(tokenId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "SSH details not found for token ID: " + tokenId));
    }

    public InstaBoxSshDetailsConfigEntity findByMachineId(String machineId) {

        return instaBoxSshDetailsConfigRepository.findByMachineId(machineId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "SSH details not found for machine ID: " + machineId));
    }

    public Long deleteSshConfigDetails(String tokenId) {

        return instaBoxSshDetailsConfigRepository.deleteByTokenId(tokenId);
    }

    public InstaBoxSshDetailsConfigEntity addSshConfigDetails(InstaboxSshTockenResponseDto response) {

        InstaBoxSshDetailsConfigEntity config = new InstaBoxSshDetailsConfigEntity();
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

        return addSshConfigDetails(config);
    }

    public Optional<InstaBoxSshDetailsConfigEntity> findActiveByMachineId(String machineId) {
        return instaBoxSshDetailsConfigRepository.findByMachineIdAndRevokedFalse(machineId);
    }

    public List<InstaBoxSshDetailsConfigEntity> findAllByMachineId(String machineId) {
        return instaBoxSshDetailsConfigRepository.findAllByMachineId(machineId);
    }

    public boolean existsActiveByMachineId(String machineId) {
        return instaBoxSshDetailsConfigRepository.existsByMachineIdAndRevokedFalse(machineId);
    }

    @Transactional
    public InstaBoxSshDetailsConfigEntity markAsRevoked(String tokenId) {

        InstaBoxSshDetailsConfigEntity config = findByTokenId(tokenId);

        if (Boolean.TRUE.equals(config.getRevoked())) {
            return config;
        }

        config.setRevoked(true);
        config.setRevokedAt(Instant.now());
        config.setBackgroundActive(false);

        config.setToken("");
        config.setCommand(null);
        config.setMoshCommand(null);

        return instaBoxSshDetailsConfigRepository.save(config);
    }
}