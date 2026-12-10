package com.kamalkavin96.backend.aiven.service.postgresql;

import com.kamalkavin96.backend.aiven.client.postgresql.AivenPostgresConfigApiClient;

import com.kamalkavin96.backend.aiven.dto.api.postgresql.response.AivenPostgresConfigResponse;
import com.kamalkavin96.backend.aiven.dto.client.postgresql.request.AivenPostgresConfigUpdateRequest;
import com.kamalkavin96.backend.aiven.dto.client.postgresql.response.*;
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

import tools.jackson.databind.JsonNode;

import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.function.Supplier;

@Slf4j
@Service
@RequiredArgsConstructor
public class AivenPostgresConfigService {

    private static final Set<String> EDITABLE_PG_SETTINGS = Set.of(
            "log_min_duration_statement",
            "idle_in_transaction_session_timeout",
            "statement_timeout",
            "lock_timeout",
            "max_parallel_workers",
            "max_parallel_workers_per_gather");

    private final AivenPostgresConfigApiClient configApiClient;

    private final AivenPostgresConfigPersistenceService persistenceService;

    private final AivenServicePersistenceService servicePersistenceService;

    private final AivenCredentialService credentialService;

    private final AivenCredentialPersistenceService credentialPersistenceService;

    /**
     * Retrieve local configuration inventory.
     */
    public AivenPostgresConfigResponse getConfiguration(
            Long serviceId) {

        return persistenceService.findConfiguration(
                serviceId);
    }

    /**
     * Retrieve current configuration and schema from Aiven.
     */
    public AivenPostgresConfigResponse syncConfiguration(

            Long credentialId,

            Long serviceId) {

        OperationContext context = prepareOperation(
                credentialId,
                serviceId);

        AivenPostgresConfigDto configuration = configApiClient.getConfiguration(

                context.apiToken(),

                context.projectId(),

                context.serviceName());

        AivenPostgresConfigSchemaResponse schema = configApiClient.getSchema(

                context.apiToken(),

                context.projectId());

        AivenPostgresConfigResponse response = saveConfiguration(
                context,
                serviceId,
                configuration,
                schema);

        log.info(
                "Synchronized PostgreSQL configuration for service {}",
                serviceId);

        return response;
    }

    /**
     * Retrieve and synchronize the configuration schema.
     */
    public AivenPostgresConfigResponse syncSchema(

            Long credentialId,

            Long serviceId) {

        OperationContext context = prepareOperation(
                credentialId,
                serviceId);

        AivenPostgresConfigSchemaResponse schema = configApiClient.getSchema(

                context.apiToken(),

                context.projectId());

        return saveConfiguration(
                context,
                serviceId,
                null,
                schema);
    }

    /**
     * Validate a configuration update without applying it.
     */
    public AivenMessageResponse validateConfiguration(

            Long credentialId,

            Long serviceId,

            AivenPostgresConfigUpdateRequest request) {

        OperationContext context = prepareOperation(
                credentialId,
                serviceId);

        AivenPostgresConfigSchemaResponse schema = configApiClient.getSchema(

                context.apiToken(),

                context.projectId());

        validateRequest(
                request,
                schema.userConfigSchema());

        return new AivenMessageResponse(
                "Local configuration validation passed",
                List.of());
    }

    /**
     * Validate and update PostgreSQL configuration.
     */
    public AivenMessageResponse updateConfiguration(

            Long credentialId,

            Long serviceId,

            String confirmation,

            AivenPostgresConfigUpdateRequest request) {

        OperationContext context = prepareOperation(
                credentialId,
                serviceId);

        if (!Objects.equals(
                confirmation,
                context.serviceName())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Confirmation must match the service name");
        }

        AivenPostgresConfigSchemaResponse schema = configApiClient.getSchema(

                context.apiToken(),

                context.projectId());

        validateRequest(
                request,
                schema.userConfigSchema());

        configApiClient.updateConfiguration(

                context.apiToken(),

                context.projectId(),

                context.serviceName(),

                request);

        log.info(
                "Aiven accepted PostgreSQL configuration update for service {}",
                serviceId);

        return new AivenMessageResponse(
                "Configuration update accepted. Synchronize to refresh inventory.",
                List.of());
    }

    /**
     * Validate approved properties against the remote schema.
     */
    private void validateRequest(

            AivenPostgresConfigUpdateRequest request,

            JsonNode schema) {

        if (request == null ||
                request.userConfig() == null ||
                !request.userConfig().isObject() ||
                request.userConfig().isEmpty()) {

            throw badRequest(
                    "A non-empty configuration object is required");
        }

        JsonNode configuration = request.userConfig();

        if (configuration.size() != 1 ||
                !configuration.has("pg")) {

            throw badRequest(
                    "Only approved pg settings are currently editable");
        }

        JsonNode pg = configuration.path("pg");

        if (!pg.isObject() || pg.isEmpty()) {

            throw badRequest(
                    "pg must be a non-empty object");
        }

        JsonNode pgSchema = schema

                .path("properties")

                .path("pg")

                .path("properties");

        if (!pgSchema.isObject()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unsupported PostgreSQL configuration schema");
        }

        for (var entry : pg.properties()) {

            String property = entry.getKey();

            JsonNode value = entry.getValue();

            if (!EDITABLE_PG_SETTINGS.contains(property)) {

                throw badRequest(
                        "Configuration property is not enabled for editing");
            }

            JsonNode propertySchema = pgSchema.get(property);

            if (propertySchema == null ||
                    !propertySchema.isObject()) {

                throw badRequest(
                        "Unsupported configuration property: " + property);
            }

            validateInteger(
                    property,
                    value,
                    propertySchema);
        }
    }

    private void validateInteger(

            String property,

            JsonNode value,

            JsonNode schema) {

        if (!value.isIntegralNumber()) {

            throw badRequest(
                    property + " must be an integer");
        }

        if (!"integer".equals(
                schema.path("type").asText())) {

            throw badRequest(
                    "Unsupported schema type for " + property);
        }

        if (schema.path("readOnly").asBoolean(false)) {

            throw badRequest(
                    property + " is read-only");
        }

        JsonNode minimum = schema.get("minimum");

        JsonNode maximum = schema.get("maximum");

        if (minimum != null &&
                minimum.isNumber() &&
                value.decimalValue().compareTo(
                        minimum.decimalValue()) < 0) {

            throw badRequest(
                    property + " is below its minimum value");
        }

        if (maximum != null &&
                maximum.isNumber() &&
                value.decimalValue().compareTo(
                        maximum.decimalValue()) > 0) {

            throw badRequest(
                    property + " exceeds its maximum value");
        }

        JsonNode allowedValues = schema.get("enum");

        if (allowedValues != null &&
                allowedValues.isArray()) {

            boolean allowed = false;

            for (JsonNode candidate : allowedValues) {

                if (candidate.isNumber() &&
                        candidate.decimalValue().compareTo(
                                value.decimalValue()) == 0) {

                    allowed = true;

                    break;
                }
            }

            if (!allowed) {

                throw badRequest(
                        property + " contains an unsupported value");
            }
        }
    }

    private AivenPostgresConfigResponse saveConfiguration(

            OperationContext context,

            Long serviceId,

            AivenPostgresConfigDto configuration,

            AivenPostgresConfigSchemaResponse schema) {

        return executePersistence(() ->

        persistenceService.saveConfiguration(

                context.credentialId(),

                context.credentialVersion(),

                serviceId,

                context.projectId(),

                context.serviceName(),

                configuration,

                schema));
    }

    private OperationContext prepareOperation(

            Long credentialId,

            Long serviceId) {

        AivenServiceEntity service = servicePersistenceService.findById(
                serviceId);

        if (!"pg".equals(service.getServiceType())) {

            throw badRequest(
                    "The selected service is not PostgreSQL");
        }

        AivenCredentialEntity credential = credentialPersistenceService.findById(
                credentialId);

        return new OperationContext(

                credential.getId(),

                credential.getVersion(),

                credentialService.getApiToken(credential),

                service.getProject().getProjectId(),

                service.getServiceName());
    }

    private ResponseStatusException badRequest(
            String message) {

        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                message);
    }

    private <T> T executePersistence(
            Supplier<T> operation) {

        try {

            return operation.get();

        } catch (
                OptimisticLockingFailureException | DataIntegrityViolationException exception) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Local configuration inventory conflict. Synchronize again.",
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