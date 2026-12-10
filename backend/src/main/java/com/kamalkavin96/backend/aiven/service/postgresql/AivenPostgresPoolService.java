package com.kamalkavin96.backend.aiven.service.postgresql;

import com.kamalkavin96.backend.aiven.client.postgresql.AivenPostgresPoolApiClient;

import com.kamalkavin96.backend.aiven.dto.api.postgresql.response.AivenPostgresPoolResponse;
import com.kamalkavin96.backend.aiven.dto.client.postgresql.request.*;
import com.kamalkavin96.backend.aiven.dto.client.postgresql.response.AivenPostgresPoolDto;
import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;

import com.kamalkavin96.backend.aiven.entity.credential.AivenCredentialEntity;
import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;

import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialPersistenceService;
import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialService;
import com.kamalkavin96.backend.aiven.service.service.AivenServicePersistenceService;

import jakarta.validation.Validator;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Objects;
import java.util.function.Supplier;

@Slf4j
@Service
@RequiredArgsConstructor
public class AivenPostgresPoolService {

    private final AivenPostgresPoolApiClient poolApiClient;

    private final AivenPostgresPoolPersistenceService persistenceService;

    private final AivenServicePersistenceService servicePersistenceService;

    private final AivenCredentialService credentialService;

    private final AivenCredentialPersistenceService credentialPersistenceService;

    private final Validator validator;

    /**
     * Retrieve locally stored pools.
     */
    public List<AivenPostgresPoolResponse> getPools(

            Long serviceId,

            boolean includeMissing) {

        return persistenceService.findPools(
                serviceId,
                includeMissing);
    }

    /**
     * Retrieve a single local pool.
     */
    public AivenPostgresPoolResponse getPool(

            Long serviceId,

            String poolName) {

        validatePoolName(poolName);

        return persistenceService.findPool(
                serviceId,
                poolName);
    }

    /**
     * Synchronize remote connection pools.
     */
    public List<AivenPostgresPoolResponse> syncPools(

            Long credentialId,

            Long serviceId) {

        OperationContext context = prepareOperation(
                credentialId,
                serviceId);

        List<AivenPostgresPoolDto> pools = poolApiClient.getPools(

                context.apiToken(),

                context.projectId(),

                context.serviceName());

        List<AivenPostgresPoolResponse> result = executePersistence(() -> persistenceService.syncPools(

                context.credentialId(),

                context.credentialVersion(),

                serviceId,

                pools));

        log.info(
                "Synchronized {} connection pools for service {}",
                result.size(),
                serviceId);

        return result;
    }

    /**
     * Create a remote connection pool.
     */
    public AivenMessageResponse createPool(

            Long credentialId,

            Long serviceId,

            AivenPostgresPoolCreateRequest request) {

        validateRequest(request);

        validatePoolName(request.poolName());

        validateOptionalName(request.username());

        OperationContext context = prepareOperation(
                credentialId,
                serviceId);

        AivenMessageResponse response = poolApiClient.createPool(

                context.apiToken(),

                context.projectId(),

                context.serviceName(),

                request);

        log.info(
                "Aiven accepted connection pool creation for service {}",
                serviceId);

        return response;
    }

    /**
     * Update a remote connection pool.
     */
    public AivenMessageResponse updatePool(

            Long credentialId,

            Long serviceId,

            String poolName,

            AivenPostgresPoolUpdateRequest request) {

        validatePoolName(poolName);

        validateRequest(request);

        if (request.isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "At least one pool property must be provided");
        }

        validateOptionalName(request.database());

        validateOptionalName(request.username());

        OperationContext context = prepareOperation(
                credentialId,
                serviceId);

        AivenMessageResponse response = poolApiClient.updatePool(

                context.apiToken(),

                context.projectId(),

                context.serviceName(),

                poolName,

                request);

        log.info(
                "Aiven accepted connection pool update for service {}",
                serviceId);

        return response;
    }

    /**
     * Delete a remote connection pool.
     */
    public AivenMessageResponse deletePool(

            Long credentialId,

            Long serviceId,

            String poolName,

            String confirmation) {

        validatePoolName(poolName);

        if (!Objects.equals(
                poolName,
                confirmation)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Confirmation must exactly match the pool name");
        }

        OperationContext context = prepareOperation(
                credentialId,
                serviceId);

        AivenMessageResponse response = poolApiClient.deletePool(

                context.apiToken(),

                context.projectId(),

                context.serviceName(),

                poolName);

        executePersistence(() -> {

            persistenceService.markPoolDeleted(

                    context.credentialId(),

                    context.credentialVersion(),

                    serviceId,

                    poolName);

            return null;
        });

        log.info(
                "Aiven accepted connection pool deletion for service {}",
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

    private void validateRequest(Object request) {

        if (request == null ||
                !validator.validate(request).isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid connection pool request");
        }
    }

    private void validatePoolName(String poolName) {

        if (poolName == null ||
                poolName.isBlank() ||
                poolName.length() > 63) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid connection pool name");
        }
    }

    private void validateOptionalName(String value) {

        if (value != null && value.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Database or username cannot be blank");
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
                    "Local pool inventory conflict. Synchronize before retrying.",
                    exception);
        }
    }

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