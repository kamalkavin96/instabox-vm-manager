package com.kamalkavin96.backend.aiven.service.credential;

import com.kamalkavin96.backend.aiven.entity.credential.AivenCredentialEntity;
import com.kamalkavin96.backend.aiven.repository.credential.AivenCredentialRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AivenCredentialPersistenceService {

    private final AivenCredentialRepository repository;

    @Transactional(readOnly = true)
    public List<AivenCredentialEntity> findAll() {

        return repository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional(readOnly = true)
    public AivenCredentialEntity findById(Long id) {

        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Aiven credential not found"));
    }

    @Transactional(readOnly = true)
    public List<AivenCredentialEntity> findEnabled() {

        return repository.findByEnabledTrue();
    }

    @Transactional(readOnly = true)
    public boolean existsByFingerprint(
            String fingerprint) {

        return repository.existsByTokenFingerprint(
                fingerprint);
    }

    @Transactional(readOnly = true)
    public boolean existsByFingerprint(
            String fingerprint,
            Long excludedId) {

        return repository.existsByTokenFingerprintAndIdNot(
                fingerprint,
                excludedId);
    }

    @Transactional
    public AivenCredentialEntity save(
            AivenCredentialEntity entity) {

        return repository.saveAndFlush(entity);
    }

    @Transactional
    public void updateValidationStatus(
            Long id,
            Long expectedVersion,
            String status) {

        AivenCredentialEntity entity = findById(id);

        if (!java.util.Objects.equals(
                entity.getVersion(),
                expectedVersion)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Credential changed during validation");
        }

        entity.setLastValidatedAt(Instant.now());

        entity.setLastValidationStatus(status);
    }

    @Transactional
    public void updateSyncTime(Long id) {

        AivenCredentialEntity entity = findById(id);

        entity.setLastSyncedAt(Instant.now());
    }

    @Transactional
    public void delete(Long id) {

        AivenCredentialEntity entity = findById(id);

        repository.delete(entity);
    }
}