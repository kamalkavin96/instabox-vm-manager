package com.kamalkavin96.backend.aiven.client.kafka;

import com.kamalkavin96.backend.aiven.dto.client.common.AivenProjectCaResponse;

import com.kamalkavin96.backend.aiven.dto.client.kafka.response.*;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;

import com.kamalkavin96.backend.aiven.exception.AivenApiException;

import org.springframework.beans.factory.annotation.Qualifier;

import org.springframework.http.HttpHeaders;

import org.springframework.stereotype.Component;

import org.springframework.web.client.RestClient;

import java.io.ByteArrayInputStream;

import java.nio.charset.StandardCharsets;

import java.security.cert.CertificateException;
import java.security.cert.CertificateFactory;

import java.util.List;

import static com.kamalkavin96.backend.aiven.constants.AivenApiConstants.*;

@Component
public class AivenKafkaConnectionApiClient {

    private final RestClient restClient;

    public AivenKafkaConnectionApiClient(

            @Qualifier("aivenRestClient") RestClient restClient) {

        this.restClient = restClient;
    }

    /**
     * Retrieve non-secret Kafka connection information.
     */
    public AivenKafkaConnectionDto getConnectionDetails(

            String apiToken,

            String projectId,

            String serviceName) {

        AivenKafkaConnectionApiResponse response = restClient.get()

                .uri(uriBuilder -> uriBuilder

                        .path(SERVICE_DETAILS)

                        .queryParam(
                                "include_secrets",
                                false)

                        .build(
                                projectId,
                                serviceName))

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))

                .retrieve()

                .body(
                        AivenKafkaConnectionApiResponse.class);

        if (response == null) {

            throw invalidResponse();
        }

        validateErrors(response.errors());

        AivenKafkaConnectionDto service = response.service();

        if (service == null

                || !serviceName.equals(service.serviceName())

                || !"kafka".equals(service.serviceType())) {

            throw invalidResponse();
        }

        if (service.project() != null

                && !projectId.equals(service.project())) {

            throw invalidResponse();
        }

        return service;
    }

    /**
     * Retrieve the project CA certificate.
     */
    public String getCaCertificate(

            String apiToken,

            String projectId) {

        AivenProjectCaResponse response = restClient.get()

                .uri(
                        PROJECT_CA_CERTIFICATE,
                        projectId)

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))

                .retrieve()

                .body(AivenProjectCaResponse.class);

        if (response == null) {

            throw invalidResponse();
        }

        validateErrors(response.errors());

        validateCertificate(response.certificate());

        return response.certificate();
    }

    private void validateCertificate(String certificate) {

        if (certificate == null

                || certificate.isBlank()

                || certificate.contains("PRIVATE KEY")

                || !certificate.contains(
                        "-----BEGIN CERTIFICATE-----")

                || !certificate.contains(
                        "-----END CERTIFICATE-----")) {

            throw invalidResponse();
        }

        try {

            CertificateFactory factory = CertificateFactory.getInstance("X.509");

            var certificates = factory.generateCertificates(

                    new ByteArrayInputStream(

                            certificate.getBytes(
                                    StandardCharsets.UTF_8)));

            if (certificates.isEmpty()) {

                throw invalidResponse();
            }

        } catch (CertificateException exception) {

            throw invalidResponse();
        }
    }

    private void validateErrors(
            List<AivenErrorDto> errors) {

        if (errors != null && !errors.isEmpty()) {

            throw new AivenApiException(

                    502,

                    "aiven_connection_error",

                    "Aiven returned Kafka connection errors");
        }
    }

    private String authorization(String apiToken) {

        if (apiToken == null || apiToken.isBlank()) {

            throw new AivenApiException(

                    400,

                    "missing_api_token",

                    "Aiven API token is required");
        }

        return AUTH_PREFIX + apiToken;
    }

    private AivenApiException invalidResponse() {

        return new AivenApiException(

                502,

                "invalid_aiven_response",

                "Invalid Aiven Kafka connection response");
    }
}