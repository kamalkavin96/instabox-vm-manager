package com.kamalkavin96.backend.aiven.service.credential;

import com.kamalkavin96.backend.aiven.dto.api.credential.request.AivenCredentialCreateRequest;
import com.kamalkavin96.backend.aiven.dto.api.credential.request.AivenCredentialUpdateRequest;
import com.kamalkavin96.backend.aiven.dto.api.credential.response.AivenCredentialResponse;
import com.kamalkavin96.backend.aiven.entity.credential.AivenCredentialEntity;
import com.kamalkavin96.backend.aiven.security.AivenTokenEncryption;

import lombok.RequiredArgsConstructor;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AivenCredentialService {

    private final AivenCredentialPersistenceService persistenceService;

    private final AivenTokenEncryption tokenEncryption;

    public List<AivenCredentialResponse> getAllCredentials() {

        return persistenceService.findAll()
                .stream()
                .map(AivenCredentialResponse::from)
                .toList();
    }

    public AivenCredentialResponse getCredential(Long id) {

        return AivenCredentialResponse.from(
                persistenceService.findById(id));
    }

    public AivenCredentialResponse createCredential(
            AivenCredentialCreateRequest request) {

        String token = requireText(
                request.apiToken(),
                "API token");

        String fingerprint = tokenEncryption.fingerprint(token);

        if (persistenceService.existsByFingerprint(fingerprint)) {

            throw duplicateCredential();
        }

        validateExpiration(request.expiresAt());

        AivenCredentialEntity entity = new AivenCredentialEntity();

        entity.setName(
                requireText(request.name(), "Credential name"));

        entity.setDescription(request.description());

        entity.setExpiresAt(request.expiresAt());

        entity.setEnabled(true);

        entity.setLastValidationStatus("NOT_VALIDATED");

        updateToken(entity, token, fingerprint);

        return saveCredential(entity);
    }

    public AivenCredentialResponse updateCredential(
            Long id,
            AivenCredentialUpdateRequest request) {

        AivenCredentialEntity entity = persistenceService.findById(id);

        if (request.name() != null) {

            entity.setName(
                    requireText(request.name(), "Credential name"));
        }

        if (request.description() != null) {

            entity.setDescription(request.description());
        }

        if (request.enabled() != null) {

            entity.setEnabled(request.enabled());
        }

        if (request.expiresAt() != null) {

            validateExpiration(request.expiresAt());

            entity.setExpiresAt(request.expiresAt());
        }

        if (request.apiToken() != null) {

            String token = requireText(
                    request.apiToken(),
                    "API token");

            String fingerprint = tokenEncryption.fingerprint(token);

            if (persistenceService.existsByFingerprint(
                    fingerprint,
                    id)) {

                throw duplicateCredential();
            }

            updateToken(entity, token, fingerprint);
        }

        return saveCredential(entity);
    }

    public void deleteCredential(Long id) {

        persistenceService.delete(id);
    }

    public String getApiToken(Long id) {

        return getApiToken(
                persistenceService.findById(id));
    }

    public String getApiToken(AivenCredentialEntity entity) {

        if (!entity.isEnabled()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Aiven credential is disabled");
        }

        if (entity.getExpiresAt() != null &&
                !entity.getExpiresAt().isAfter(Instant.now())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Aiven credential has expired");
        }

        return tokenEncryption.decrypt(
                entity.getTokenCiphertext());
    }

    private void updateToken(
            AivenCredentialEntity entity,
            String token,
            String fingerprint) {

        entity.setTokenCiphertext(
                tokenEncryption.encrypt(token));

        entity.setTokenFingerprint(fingerprint);

        entity.setTokenSuffix(
                token.length() > 4
                        ? token.substring(token.length() - 4)
                        : "");

        entity.setLastValidatedAt(null);

        entity.setLastValidationStatus("NOT_VALIDATED");

        entity.setLastSyncedAt(null);
    }

    private AivenCredentialResponse saveCredential(
            AivenCredentialEntity entity) {

        try {

            return AivenCredentialResponse.from(
                    persistenceService.save(entity));

        } catch (OptimisticLockingFailureException exception) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Credential was modified by another request");

        } catch (DataIntegrityViolationException exception) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Credential conflicts with existing data");
        }
    }

    private String requireText(
            String value,
            String fieldName) {

        if (value == null || value.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    fieldName + " is required");
        }

        return value.trim();
    }

    private void validateExpiration(Instant expiresAt) {

        if (expiresAt != null &&
                !expiresAt.isAfter(Instant.now())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Expiration must be in the future");
        }
    }

    private ResponseStatusException duplicateCredential() {

        return new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Aiven API token already registered");
    }
}