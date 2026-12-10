package com.kamalkavin96.backend.aiven.service.postgresql;

import com.kamalkavin96.backend.aiven.client.postgresql.AivenPostgresConnectionApiClient;

import com.kamalkavin96.backend.aiven.dto.api.postgresql.response.*;
import com.kamalkavin96.backend.aiven.dto.client.postgresql.response.AivenPostgresConnectionDto;

import com.kamalkavin96.backend.aiven.entity.credential.AivenCredentialEntity;
import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;

import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialPersistenceService;
import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialService;
import com.kamalkavin96.backend.aiven.service.service.AivenServicePersistenceService;

import com.kamalkavin96.backend.aiven.util.postgresql.AivenPostgresConnectionConfigGenerator;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;

@Service
@RequiredArgsConstructor
public class AivenPostgresConnectionService {

    private final AivenPostgresConnectionApiClient connectionApiClient;

    private final AivenPostgresConnectionConfigGenerator configGenerator;

    private final AivenServicePersistenceService servicePersistenceService;

    private final AivenCredentialService credentialService;

    private final AivenCredentialPersistenceService credentialPersistenceService;

    /**
     * Retrieve PostgreSQL connection details.
     */
    public AivenPostgresConnectionResponse getConnectionDetails(

            Long credentialId,

            Long serviceId) {

        OperationContext context = prepareOperation(credentialId, serviceId);

        AivenPostgresConnectionDto connection = connectionApiClient.getConnectionDetails(

                context.apiToken(),

                context.projectId(),

                context.serviceName());

        var parameters = connection.connectionParameters();

        validateParameters(parameters);

        String jdbcUrl = configGenerator.generateJdbcUrl(

                parameters.host(),

                parameters.port(),

                parameters.dbname());

        String connectionUri = configGenerator.generateConnectionUri(

                parameters.host(),

                parameters.port(),

                parameters.dbname(),

                parameters.user());

        return new AivenPostgresConnectionResponse(

                serviceId,

                context.organizationId(),

                context.projectId(),

                connection.serviceName(),

                connection.serviceVersion(),

                connection.state(),

                parameters.host(),

                parameters.port(),

                parameters.dbname(),

                parameters.user(),

                parameters.sslmode(),

                "verify-full",

                jdbcUrl,

                connectionUri,

                false,

                Instant.now());
    }

    /**
     * Generate application connection configurations.
     */
    public AivenPostgresConnectionConfigResponse getConfigurations(

            Long credentialId,

            Long serviceId) {

        AivenPostgresConnectionResponse connection = getConnectionDetails(
                credentialId,
                serviceId);

        return configGenerator.generate(connection);
    }

    /**
     * Retrieve the PostgreSQL project CA certificate.
     */
    public String getCaCertificate(

            Long credentialId,

            Long serviceId) {

        OperationContext context = prepareOperation(
                credentialId,
                serviceId);

        // Verify that the selected credential can read the service.
        connectionApiClient.getConnectionDetails(

                context.apiToken(),

                context.projectId(),

                context.serviceName());

        return connectionApiClient.getCaCertificate(

                context.apiToken(),

                context.projectId());
    }

    private void validateParameters(

            AivenPostgresConnectionDto.ConnectionParameters parameters) {

        if (parameters == null ||
                isBlank(parameters.host()) ||
                parameters.port() == null ||
                parameters.port() < 1 ||
                parameters.port() > 65535 ||
                isBlank(parameters.dbname()) ||
                isBlank(parameters.user())) {

            throw new ResponseStatusException(

                    HttpStatus.SERVICE_UNAVAILABLE,

                    "PostgreSQL connection details are not available");
        }

        if (!parameters.host().matches(
                "[A-Za-z0-9][A-Za-z0-9.-]{0,252}")) {

            throw new ResponseStatusException(

                    HttpStatus.BAD_GATEWAY,

                    "Invalid PostgreSQL hostname");
        }

        if (containsControlCharacters(parameters.dbname()) ||
                containsControlCharacters(parameters.user())) {

            throw new ResponseStatusException(

                    HttpStatus.BAD_GATEWAY,

                    "Invalid PostgreSQL connection parameters");
        }
    }

    private boolean containsControlCharacters(String value) {

        return value.chars()
                .anyMatch(Character::isISOControl);
    }

    private boolean isBlank(String value) {

        return value == null || value.isBlank();
    }

    private OperationContext prepareOperation(

            Long credentialId,

            Long serviceId) {

        AivenServiceEntity service = servicePersistenceService.findById(serviceId);

        if (!"pg".equals(service.getServiceType())) {

            throw new ResponseStatusException(

                    HttpStatus.BAD_REQUEST,

                    "The selected service is not PostgreSQL");
        }

        AivenCredentialEntity credential = credentialPersistenceService.findById(
                credentialId);

        return new OperationContext(

                credentialService.getApiToken(credential),

                service.getProject().getOrganizationId(),

                service.getProject().getProjectId(),

                service.getServiceName());
    }

    private record OperationContext(

            String apiToken,

            String organizationId,

            String projectId,

            String serviceName

    ) {

        @Override
        public String toString() {

            return "OperationContext[REDACTED]";
        }
    }
}