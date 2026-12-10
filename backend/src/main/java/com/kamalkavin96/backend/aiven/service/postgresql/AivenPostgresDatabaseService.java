package com.kamalkavin96.backend.aiven.service.postgresql;

import com.kamalkavin96.backend.aiven.client.postgresql.AivenPostgresDatabaseApiClient;

import com.kamalkavin96.backend.aiven.dto.api.postgresql.response.AivenPostgresDatabaseResponse;
import com.kamalkavin96.backend.aiven.dto.client.postgresql.request.AivenPostgresDatabaseCreateRequest;
import com.kamalkavin96.backend.aiven.dto.client.postgresql.response.AivenPostgresDatabaseDto;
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
public class AivenPostgresDatabaseService {

    private static final Set<String> PROTECTED_DATABASES =
            Set.of(
                    "defaultdb",
                    "postgres",
                    "template0",
                    "template1"
            );

    private final AivenPostgresDatabaseApiClient databaseApiClient;

    private final AivenPostgresDatabasePersistenceService persistenceService;

    private final AivenServicePersistenceService servicePersistenceService;

    private final AivenCredentialService credentialService;

    private final AivenCredentialPersistenceService credentialPersistenceService;

    /**
     * Retrieve locally stored databases.
     */
    public List<AivenPostgresDatabaseResponse> getDatabases(

            Long serviceId,

            boolean includeMissing) {

        return persistenceService.findDatabases(
                serviceId,
                includeMissing
        );
    }

    /**
     * Fetch all remote databases and synchronize local inventory.
     */
    public List<AivenPostgresDatabaseResponse> syncDatabases(

            Long credentialId,

            Long serviceId) {

        AivenServiceEntity service =
                requirePostgresService(serviceId);

        AivenCredentialEntity credential =
                credentialPersistenceService.findById(
                        credentialId
                );

        String apiToken =
                credentialService.getApiToken(credential);

        List<AivenPostgresDatabaseDto> databases =
                databaseApiClient.getDatabases(

                        apiToken,

                        service.getProject().getProjectId(),

                        service.getServiceName()
                );

        List<AivenPostgresDatabaseResponse> result =
                executePersistence(() ->
                        persistenceService.syncDatabases(

                                credential.getId(),

                                credential.getVersion(),

                                serviceId,

                                databases
                        )
                );

        log.info(
                "Synchronized {} PostgreSQL databases for service {}",
                result.size(),
                serviceId
        );

        return result;
    }

    /**
     * Create a remote PostgreSQL database.
     */
    public AivenMessageResponse createDatabase(

            Long credentialId,

            Long serviceId,

            AivenPostgresDatabaseCreateRequest request) {

        if (request == null ||
                request.database() == null ||
                request.database().isBlank() ||
                request.database().length() > 40) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid PostgreSQL database name"
            );
        }

        AivenServiceEntity service =
                requirePostgresService(serviceId);

        AivenCredentialEntity credential =
                credentialPersistenceService.findById(
                        credentialId
                );

        String apiToken =
                credentialService.getApiToken(credential);

        AivenMessageResponse response =
                databaseApiClient.createDatabase(

                        apiToken,

                        service.getProject().getProjectId(),

                        service.getServiceName(),

                        request
                );

        log.info(
                "Aiven accepted database creation for service {}",
                serviceId
        );

        return response;
    }

    /**
     * Delete a remote PostgreSQL database.
     */
    public AivenMessageResponse deleteDatabase(

            Long credentialId,

            Long serviceId,

            String databaseName,

            String confirmation) {

        validateDeletion(
                databaseName,
                confirmation
        );

        AivenServiceEntity service =
                requirePostgresService(serviceId);

        AivenCredentialEntity credential =
                credentialPersistenceService.findById(
                        credentialId
                );

        String apiToken =
                credentialService.getApiToken(credential);

        AivenMessageResponse response =
                databaseApiClient.deleteDatabase(

                        apiToken,

                        service.getProject().getProjectId(),

                        service.getServiceName(),

                        databaseName
                );

        executePersistence(() -> {

            persistenceService.markDatabaseDeleted(

                    credential.getId(),

                    credential.getVersion(),

                    serviceId,

                    databaseName
            );

            return null;
        });

        log.info(
                "Aiven accepted database deletion for service {}",
                serviceId
        );

        return response;
    }

    /**
     * Validate the parent service.
     */
    private AivenServiceEntity requirePostgresService(
            Long serviceId) {

        AivenServiceEntity service =
                servicePersistenceService.findById(
                        serviceId
                );

        if (!"pg".equals(service.getServiceType())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "The selected service is not PostgreSQL"
            );
        }

        return service;
    }

    /**
     * Prevent accidental deletion of protected databases.
     */
    private void validateDeletion(

            String databaseName,

            String confirmation) {

        if (databaseName == null ||
                databaseName.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Database name is required"
            );
        }

        if (PROTECTED_DATABASES.contains(databaseName)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This database is protected from deletion"
            );
        }

        if (!Objects.equals(
                databaseName,
                confirmation)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Confirmation must exactly match the database name"
            );
        }
    }

    /**
     * Handle local persistence conflicts.
     */
    private <T> T executePersistence(
            Supplier<T> operation) {

        try {

            return operation.get();

        } catch (
                OptimisticLockingFailureException |
                DataIntegrityViolationException exception) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Local database inventory conflict. Synchronize before retrying.",
                    exception
            );
        }
    }
}