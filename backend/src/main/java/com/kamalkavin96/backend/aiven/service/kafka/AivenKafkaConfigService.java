package com.kamalkavin96.backend.aiven.service.kafka;

import com.kamalkavin96.backend.aiven.client.kafka.AivenKafkaConfigApiClient;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaConfigResponse;
import com.kamalkavin96.backend.aiven.dto.client.kafka.request.AivenKafkaConfigUpdateRequest;
import com.kamalkavin96.backend.aiven.dto.client.kafka.response.AivenKafkaConfigDto;
import com.kamalkavin96.backend.aiven.dto.client.kafka.response.AivenKafkaConfigSchemaResponse;
import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;

import com.kamalkavin96.backend.aiven.policy.kafka.AivenKafkaConfigPolicy;

import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialService;
import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialPersistenceService;
import com.kamalkavin96.backend.aiven.service.service.AivenServicePersistenceService;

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
public class AivenKafkaConfigService {

    private final AivenKafkaConfigApiClient configApiClient;

    private final AivenKafkaConfigPersistenceService persistenceService;

    private final AivenServicePersistenceService servicePersistenceService;

    private final AivenCredentialService credentialService;

    private final AivenCredentialPersistenceService credentialPersistenceService;

    private final AivenKafkaConfigPolicy configPolicy;

    /**
     * Retrieve local configuration.
     */
    public AivenKafkaConfigResponse getConfiguration(
            Long serviceId) {

        return persistenceService.findConfiguration(
                serviceId
        );
    }

    /**
     * Synchronize Kafka configuration and schema.
     */
    public AivenKafkaConfigResponse syncConfiguration(
            Long credentialId,
            Long serviceId) {

        Instant startedAt = Instant.now();

        OperationContext context =
                prepareOperation(
                        credentialId,
                        serviceId
                );

        var configuration =
                configApiClient.getConfiguration(

                        context.apiToken(),

                        context.projectId(),

                        context.serviceName()
                );

        var schema =
                configApiClient.getSchema(

                        context.apiToken(),

                        context.projectId()
                );

        return saveConfiguration(

                credentialId,

                serviceId,

                context,

                startedAt,

                configuration,

                schema
        );
    }

    /**
     * Synchronize only the configuration schema.
     */
    public AivenKafkaConfigResponse syncSchema(
            Long credentialId,
            Long serviceId) {

        Instant startedAt = Instant.now();

        OperationContext context =
                prepareOperation(
                        credentialId,
                        serviceId
                );

        var schema = configApiClient.getSchema(

                context.apiToken(),

                context.projectId()
        );

        return saveConfiguration(

                credentialId,

                serviceId,

                context,

                startedAt,

                null,

                schema
        );
    }

    /**
     * Validate configuration without modifying Kafka.
     */
    public AivenMessageResponse validateConfiguration(
            Long credentialId,
            Long serviceId,
            AivenKafkaConfigUpdateRequest request) {

        OperationContext context =
                prepareOperation(
                        credentialId,
                        serviceId
                );

        var schema = configApiClient.getSchema(

                context.apiToken(),

                context.projectId()
        );

        configPolicy.validate(
                request,
                schema.userConfigSchema()
        );

        return new AivenMessageResponse(

                "Configuration passed local validation",

                List.of()
        );
    }

    /**
     * Update approved Kafka configuration properties.
     */
    public AivenMessageResponse updateConfiguration(
            Long credentialId,
            Long serviceId,
            String confirmation,
            AivenKafkaConfigUpdateRequest request) {

        OperationContext context =
                prepareOperation(
                        credentialId,
                        serviceId
                );

        if (!context.serviceName().equals(confirmation)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Confirmation must match the Kafka service name"
            );
        }

        var schema = configApiClient.getSchema(

                context.apiToken(),

                context.projectId()
        );

        configPolicy.validate(

                request,

                schema.userConfigSchema()
        );

        configPolicy.requireMutationAllowed(request);

        configApiClient.updateConfiguration(

                context.apiToken(),

                context.projectId(),

                context.serviceName(),

                request
        );

        return new AivenMessageResponse(

                "Kafka configuration update accepted. Synchronize again to refresh local configuration.",

                List.of()
        );
    }

    private AivenKafkaConfigResponse saveConfiguration(
            Long credentialId,
            Long serviceId,
            OperationContext context,
            Instant startedAt,
            AivenKafkaConfigDto configuration,
            AivenKafkaConfigSchemaResponse schema) {

        try {

            return persistenceService.saveConfiguration(

                    credentialId,

                    context.credentialVersion(),

                    serviceId,

                    context.serviceVersion(),

                    startedAt,

                    configuration,

                    schema
            );

        } catch (OptimisticLockingFailureException
                 | DataIntegrityViolationException exception) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Concurrent Kafka configuration synchronization detected"
            );
        }
    }

    private OperationContext prepareOperation(
            Long credentialId,
            Long serviceId) {

        var service =
                servicePersistenceService.findById(
                        serviceId
                );

        if (!"kafka".equals(service.getServiceType())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "The selected service is not Kafka"
            );
        }

        if (!servicePersistenceService.hasAccess(
                credentialId,
                serviceId)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Synchronize service access before managing configuration"
            );
        }

        var credential =
                credentialPersistenceService.findById(
                        credentialId
                );

        return new OperationContext(

                credentialService.getApiToken(credential),

                credential.getVersion(),

                service.getVersion(),

                service.getProject().getProjectId(),

                service.getServiceName()
        );
    }

    private record OperationContext(

            String apiToken,

            Long credentialVersion,

            Long serviceVersion,

            String projectId,

            String serviceName

    ) {

        @Override
        public String toString() {

            return "OperationContext[REDACTED]";
        }
    }
}