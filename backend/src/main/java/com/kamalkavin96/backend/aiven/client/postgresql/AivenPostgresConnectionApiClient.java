package com.kamalkavin96.backend.aiven.client.postgresql;

import com.kamalkavin96.backend.aiven.dto.client.common.AivenProjectCaResponse;
import com.kamalkavin96.backend.aiven.dto.client.postgresql.response.*;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;
import com.kamalkavin96.backend.aiven.exception.AivenApiException;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.security.cert.CertificateFactory;
import java.util.List;

import static com.kamalkavin96.backend.aiven.constants.AivenApiConstants.*;

@Component
public class AivenPostgresConnectionApiClient {

    private final RestClient restClient;

    public AivenPostgresConnectionApiClient(

            @Qualifier("aivenRestClient") RestClient restClient) {

        this.restClient = restClient;
    }

    /**
     * Retrieve non-secret PostgreSQL connection information.
     */
    public AivenPostgresConnectionDto getConnectionDetails(

            String apiToken,

            String projectId,

            String serviceName) {

        var response = restClient.get()

                .uri(uriBuilder -> uriBuilder

                        .path(SERVICE_DETAILS)

                        .queryParam("include_secrets", false)

                        .build(projectId, serviceName))

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))

                .retrieve()

                .body(AivenPostgresConnectionApiResponse.class);

        if (response == null ||
                response.service() == null) {

            throw invalidResponse();
        }

        validateErrors(response.errors());

        AivenPostgresConnectionDto service = response.service();

        if (!serviceName.equals(service.serviceName()) ||
                !"pg".equals(service.serviceType())) {

            throw invalidResponse();
        }

        if (service.project() != null &&
                !projectId.equals(service.project())) {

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

        if (response == null ||
                response.certificate() == null ||
                response.certificate().isBlank()) {

            throw invalidResponse();
        }

        validateErrors(response.errors());

        validateCertificate(response.certificate());

        return response.certificate();
    }

    private void validateCertificate(String certificate) {

        if (certificate.contains("PRIVATE KEY") ||
                !certificate.contains("-----BEGIN CERTIFICATE-----") ||
                !certificate.contains("-----END CERTIFICATE-----")) {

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

        } catch (java.security.cert.CertificateException exception) {

            throw invalidResponse();
        }
    }

    private void validateErrors(List<AivenErrorDto> errors) {

        if (errors != null && !errors.isEmpty()) {

            throw new AivenApiException(
                    502,
                    "aiven_connection_error",
                    "Aiven returned connection information errors");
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
                "Invalid Aiven connection information response");
    }
}