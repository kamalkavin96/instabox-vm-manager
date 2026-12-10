package com.kamalkavin96.backend.aiven.service.account;

import com.kamalkavin96.backend.aiven.client.account.AivenAccountAuthenticationApiClient;
import com.kamalkavin96.backend.aiven.dto.client.account.request.AivenAuthenticationRequest;
import com.kamalkavin96.backend.aiven.dto.client.account.response.AivenAuthenticationDto;
import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;
import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AivenAccountAuthenticationService {

    private final AivenCredentialService credentialService;

    private final AivenAccountAuthenticationApiClient apiClient;

    public List<AivenAuthenticationDto> getAuthenticationMethods(
            Long credentialId,
            String accountId) {

        return apiClient.getAuthenticationMethods(
                credentialService.getApiToken(credentialId),
                accountId
        );
    }

    public AivenAuthenticationDto getAuthenticationMethod(
            Long credentialId,
            String accountId,
            String methodId) {

        return apiClient.getAuthenticationMethod(
                credentialService.getApiToken(credentialId),
                accountId,
                methodId
        );
    }

    public AivenAuthenticationDto createAuthenticationMethod(
            Long credentialId,
            String accountId,
            AivenAuthenticationRequest request) {

        validateCreateRequest(request);

        return apiClient.createAuthenticationMethod(
                credentialService.getApiToken(credentialId),
                accountId,
                request
        );
    }

    public AivenAuthenticationDto updateAuthenticationMethod(
            Long credentialId,
            String accountId,
            String methodId,
            AivenAuthenticationRequest request) {

        validateUpdateRequest(request);

        return apiClient.updateAuthenticationMethod(
                credentialService.getApiToken(credentialId),
                accountId,
                methodId,
                request
        );
    }

    public AivenMessageResponse deleteAuthenticationMethod(
            Long credentialId,
            String accountId,
            String methodId) {

        return apiClient.deleteAuthenticationMethod(
                credentialService.getApiToken(credentialId),
                accountId,
                methodId
        );
    }

    private void validateCreateRequest(
            AivenAuthenticationRequest request) {

        if (request.authenticationMethodName() == null ||
                request.authenticationMethodName().isBlank()) {

            throw badRequest(
                    "Authentication method name is required"
            );
        }

        if (request.authenticationMethodType() == null) {

            throw badRequest(
                    "Authentication method type is required"
            );
        }

        if (request.authenticationMethodEnabled() != null) {

            throw badRequest(
                    "Enabled status cannot be supplied during creation"
            );
        }
    }

    private void validateUpdateRequest(
            AivenAuthenticationRequest request) {

        if (request.authenticationMethodType() != null) {

            throw badRequest(
                    "Authentication method type cannot be updated"
            );
        }

        if (request.authenticationMethodName() != null &&
                request.authenticationMethodName().isBlank()) {

            throw badRequest(
                    "Authentication method name cannot be blank"
            );
        }
    }

    private ResponseStatusException badRequest(
            String message) {

        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                message
        );
    }
}