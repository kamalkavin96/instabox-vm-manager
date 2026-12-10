package com.kamalkavin96.backend.aiven.service.postgresql;

import com.kamalkavin96.backend.aiven.client.postgresql.AivenPostgresUserApiClient;

import com.kamalkavin96.backend.aiven.dto.api.postgresql.response.*;
import com.kamalkavin96.backend.aiven.dto.client.postgresql.request.*;
import com.kamalkavin96.backend.aiven.dto.client.postgresql.response.AivenPostgresUserDto;
import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;

import com.kamalkavin96.backend.aiven.entity.credential.AivenCredentialEntity;
import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;

import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialPersistenceService;
import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialService;
import com.kamalkavin96.backend.aiven.service.service.AivenServicePersistenceService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.function.Supplier;

@Slf4j
@Service
@RequiredArgsConstructor
public class AivenPostgresUserService {

    private static final Set<String> PROTECTED_USERS = Set.of(
            "avnadmin",
            "postgres",
            "aiven",
            "replication");

    private final AivenPostgresUserApiClient userApiClient;

    private final AivenPostgresUserPersistenceService persistenceService;

    private final AivenServicePersistenceService servicePersistenceService;

    private final AivenCredentialService credentialService;

    private final AivenCredentialPersistenceService credentialPersistenceService;

    /**
     * Retrieve locally stored users.
     */
    public List<AivenPostgresUserResponse> getUsers(

            Long serviceId,

            boolean includeMissing) {

        return persistenceService.findUsers(
                serviceId,
                includeMissing);
    }

    /**
     * Synchronize users from Aiven.
     */
    public List<AivenPostgresUserResponse> syncUsers(

            Long credentialId,

            Long serviceId) {

        OperationContext context = prepareOperation(
                credentialId,
                serviceId);

        List<AivenPostgresUserDto> users = userApiClient.getUsers(

                context.apiToken(),

                context.projectId(),

                context.serviceName());

        List<AivenPostgresUserResponse> result = executePersistence(() -> persistenceService.syncUsers(

                context.credentialId(),

                context.credentialVersion(),

                serviceId,

                users));

        log.info(
                "Synchronized {} PostgreSQL users for service {}",
                result.size(),
                serviceId);

        return result;
    }

    /**
     * Create a PostgreSQL user.
     */
    public AivenPostgresUserCredentialResponse createUser(

            Long credentialId,

            Long serviceId,

            AivenPostgresUserCreateRequest request) {

        if (request == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "User creation request is required");
        }

        validateUsername(request.username());

        validateProtectedUser(request.username());

        OperationContext context = prepareOperation(
                credentialId,
                serviceId);

        AivenPostgresUserDto response = userApiClient.createUser(

                context.apiToken(),

                context.projectId(),

                context.serviceName(),

                request);

        log.info(
                "Aiven accepted PostgreSQL user creation for service {}",
                serviceId);

        return AivenPostgresUserCredentialResponse.from(
                serviceId,
                response);
    }

    /**
     * Reset or change a PostgreSQL user password.
     */
    public AivenMessageResponse resetPassword(

            Long credentialId,

            Long serviceId,

            String username,

            String confirmation,

            AivenPostgresUserPasswordRequest request) {

        validateUsername(username);

        validateProtectedUser(username);

        validateConfirmation(
                username,
                confirmation);

        if (request == null) {

            request = new AivenPostgresUserPasswordRequest(null);
        }

        if (request.newPassword() != null &&
                (request.newPassword().isBlank() ||
                        request.newPassword().length() < 8 ||
                        request.newPassword().length() > 256)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid password");
        }

        OperationContext context = prepareOperation(
                credentialId,
                serviceId);

        userApiClient.resetPassword(

                context.apiToken(),

                context.projectId(),

                context.serviceName(),

                username,

                request);

        log.info(
                "Aiven accepted PostgreSQL password reset for service {}",
                serviceId);

        return new AivenMessageResponse(
                "Password reset accepted by Aiven",
                List.of());
    }

    /**
     * Delete a PostgreSQL user.
     */
    public AivenMessageResponse deleteUser(

            Long credentialId,

            Long serviceId,

            String username,

            String confirmation) {

        validateUsername(username);

        validateProtectedUser(username);

        validateConfirmation(
                username,
                confirmation);

        OperationContext context = prepareOperation(
                credentialId,
                serviceId);

        AivenMessageResponse response = userApiClient.deleteUser(

                context.apiToken(),

                context.projectId(),

                context.serviceName(),

                username);

        executePersistence(() -> {

            persistenceService.markUserDeleted(

                    context.credentialId(),

                    context.credentialVersion(),

                    serviceId,

                    username);

            return null;
        });

        log.info(
                "Aiven accepted PostgreSQL user deletion for service {}",
                serviceId);

        return response;
    }

    /**
     * Prepare service and credential information.
     */
    private OperationContext prepareOperation(

            Long credentialId,

            Long serviceId) {

        AivenServiceEntity service = servicePersistenceService.findById(
                serviceId);

        if (!"pg".equals(service.getServiceType())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "The selected service is not PostgreSQL");
        }

        AivenCredentialEntity credential = credentialPersistenceService.findById(
                credentialId);

        String apiToken = credentialService.getApiToken(credential);

        return new OperationContext(

                credential.getId(),

                credential.getVersion(),

                apiToken,

                service.getProject().getProjectId(),

                service.getServiceName());
    }

    private void validateUsername(String username) {

        if (username == null ||
                username.isBlank() ||
                username.length() > 64) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid PostgreSQL username");
        }
    }

    private void validateProtectedUser(String username) {

        if (PROTECTED_USERS.contains(username) ||
                username.startsWith("pg_")) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This PostgreSQL user is protected");
        }
    }

    private void validateConfirmation(

            String username,

            String confirmation) {

        if (!Objects.equals(username, confirmation)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Confirmation must exactly match the username");
        }
    }

    private <T> T executePersistence(
            Supplier<T> operation) {

        try {

            return operation.get();

        } catch (
                OptimisticLockingFailureException | DataIntegrityViolationException exception) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Local user inventory conflict. Synchronize before retrying.",
                    exception);
        }
    }

    /**
     * Internal remote operation context.
     */
    private record OperationContext(

            Long credentialId,

            Long credentialVersion,

            String apiToken,

            String projectId,

            String serviceName

    ) {

        @Override
        public String toString() {

            return "OperationContext[REDACTED]";
        }
    }
}