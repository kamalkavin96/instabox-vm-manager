package com.kamalkavin96.backend.aiven.service.credential;

import com.kamalkavin96.backend.aiven.client.account.AivenAccountApiClient;
import com.kamalkavin96.backend.aiven.dto.api.credential.response.AivenCredentialResponse;
import com.kamalkavin96.backend.aiven.entity.credential.AivenCredentialEntity;
import com.kamalkavin96.backend.aiven.security.AivenTokenEncryption;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;

@Service
@RequiredArgsConstructor
public class AivenCredentialValidationService {

    private final AivenCredentialPersistenceService persistenceService;

    private final AivenTokenEncryption tokenEncryption;

    private final AivenAccountApiClient accountApiClient;

    public AivenCredentialResponse validateCredential(Long id) {

        AivenCredentialEntity credential = persistenceService.findById(id);

        validateCredentialState(credential);

        String apiToken = tokenEncryption.decrypt(
                credential.getTokenCiphertext());

        Long expectedVersion = credential.getVersion();

        try {

            accountApiClient.getAccounts(apiToken);

            persistenceService.updateValidationStatus(
                    id,
                    expectedVersion,
                    "VALID");

        } catch (RestClientResponseException exception) {

            int status = exception.getStatusCode().value();

            if (status == 401 || status == 403) {

                persistenceService.updateValidationStatus(
                        id,
                        expectedVersion,
                        status == 401
                                ? "INVALID"
                                : "ACCESS_DENIED");
            }

            throw exception;
        }

        return AivenCredentialResponse.from(
                persistenceService.findById(id));
    }

    private void validateCredentialState(
            AivenCredentialEntity credential) {

        if (!credential.isEnabled()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Aiven credential is disabled");
        }

        if (credential.getExpiresAt() != null &&
                !credential.getExpiresAt().isAfter(Instant.now())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Aiven credential has expired");
        }
    }
}