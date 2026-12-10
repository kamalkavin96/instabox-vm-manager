package com.kamalkavin96.backend.aiven.service.kafka;

import com.kamalkavin96.backend.aiven.client.kafka.AivenKafkaConnectionApiClient;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.*;

import com.kamalkavin96.backend.aiven.dto.client.kafka.response.AivenKafkaConnectionDto;

import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialPersistenceService;

import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialService;

import com.kamalkavin96.backend.aiven.service.service.AivenServicePersistenceService;

import com.kamalkavin96.backend.aiven.util.kafka.AivenKafkaConnectionConfigGenerator;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;

import org.springframework.stereotype.Service;

import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;

import java.util.List;
import java.util.Locale;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class AivenKafkaConnectionService {

    private final AivenKafkaConnectionApiClient connectionApiClient;

    private final AivenKafkaConnectionConfigGenerator configGenerator;

    private final AivenServicePersistenceService servicePersistenceService;

    private final AivenCredentialService credentialService;

    private final AivenCredentialPersistenceService credentialPersistenceService;

    /**
     * Retrieve Kafka connection details.
     */
    public AivenKafkaConnectionResponse getConnectionDetails(

            Long credentialId,

            Long serviceId) {

        OperationContext context = prepareOperation(
                credentialId,
                serviceId);

        AivenKafkaConnectionDto connection = connectionApiClient.getConnectionDetails(

                context.apiToken(),

                context.projectId(),

                context.serviceName());

        List<AivenKafkaConnectionResponse.ConnectionEndpoint> endpoints = extractEndpoints(connection);

        boolean sslAvailable = endpoints.stream()

                .anyMatch(endpoint -> "SSL".equals(endpoint.securityProtocol()));

        boolean saslAvailable = endpoints.stream()

                .anyMatch(endpoint -> "SASL_SSL".equals(endpoint.securityProtocol()));

        return new AivenKafkaConnectionResponse(

                serviceId,

                context.organizationId(),

                context.projectId(),

                connection.serviceName(),

                connection.serviceVersion(),

                connection.state(),

                endpoints,

                sslAvailable,

                saslAvailable,

                false,

                Instant.now());
    }

    /**
     * Generate Kafka client configurations.
     */
    public AivenKafkaConnectionConfigResponse getConfigurations(

            Long credentialId,

            Long serviceId) {

        AivenKafkaConnectionResponse connection = getConnectionDetails(
                credentialId,
                serviceId);

        return configGenerator.generate(connection);
    }

    /**
     * Retrieve the Kafka project CA certificate.
     */
    public String getCaCertificate(

            Long credentialId,

            Long serviceId) {

        OperationContext context = prepareOperation(
                credentialId,
                serviceId);

        // Verify live provider access to the selected service.
        connectionApiClient.getConnectionDetails(

                context.apiToken(),

                context.projectId(),

                context.serviceName());

        return connectionApiClient.getCaCertificate(

                context.apiToken(),

                context.projectId());
    }

    /**
     * Extract available Kafka broker endpoints.
     */
    private List<AivenKafkaConnectionResponse.ConnectionEndpoint> extractEndpoints(AivenKafkaConnectionDto connection) {

        if (connection.components() == null) {

            throw connectionUnavailable();
        }

        var endpoints = connection.components()

                .stream()

                .filter(Objects::nonNull)

                .filter(component -> "kafka".equals(component.component()))

                .map(this::mapEndpoint)

                .filter(Objects::nonNull)

                .distinct()

                .toList();

        if (endpoints.isEmpty()) {

            throw connectionUnavailable();
        }

        return endpoints;
    }

    /**
     * Map a provider component to a safe connection endpoint.
     */
    private AivenKafkaConnectionResponse.ConnectionEndpoint mapEndpoint(AivenKafkaConnectionDto.Component component) {

        String authenticationMethod = component.kafkaAuthenticationMethod();

        if (authenticationMethod == null

                || authenticationMethod.isBlank()) {

            return null;
        }

        authenticationMethod = authenticationMethod.toLowerCase(Locale.ROOT);

        String securityProtocol = switch (authenticationMethod) {

            case "certificate" -> "SSL";

            case "sasl" -> "SASL_SSL";

            default -> null;
        };

        if (securityProtocol == null) {

            return null;
        }

        validateEndpoint(
                component.host(),
                component.port());

        String bootstrapServers = component.host() + ":" + component.port();

        return new AivenKafkaConnectionResponse.ConnectionEndpoint(

                component.host(),

                component.port(),

                bootstrapServers,

                authenticationMethod,

                securityProtocol,

                component.route(),

                component.usage());
    }

    /**
     * Validate provider connection information.
     */
    private void validateEndpoint(

            String host,

            Integer port) {

        if (host == null

                || !host.matches(
                        "[A-Za-z0-9][A-Za-z0-9.-]{0,252}")

                || port == null

                || port < 1

                || port > 65535) {

            throw new ResponseStatusException(

                    HttpStatus.BAD_GATEWAY,

                    "Invalid Kafka connection endpoint");
        }
    }

    private ResponseStatusException connectionUnavailable() {

        return new ResponseStatusException(

                HttpStatus.SERVICE_UNAVAILABLE,

                "Kafka connection endpoints are not available");
    }

    /**
     * Validate service and credential access.
     */
    private OperationContext prepareOperation(

            Long credentialId,

            Long serviceId) {

        var service = servicePersistenceService.findById(serviceId);

        if (!"kafka".equals(service.getServiceType())) {

            throw new ResponseStatusException(

                    HttpStatus.BAD_REQUEST,

                    "The selected service is not Kafka");
        }

        if (!servicePersistenceService.hasAccess(

                credentialId,

                serviceId)) {

            throw new ResponseStatusException(

                    HttpStatus.FORBIDDEN,

                    "Synchronize service access before retrieving Kafka connection details");
        }

        var credential = credentialPersistenceService.findById(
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