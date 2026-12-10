package com.kamalkavin96.backend.aiven.client.postgresql;

import com.kamalkavin96.backend.aiven.dto.client.postgresql.request.*;
import com.kamalkavin96.backend.aiven.dto.client.postgresql.response.*;

import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;
import com.kamalkavin96.backend.aiven.exception.AivenApiException;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static com.kamalkavin96.backend.aiven.constants.AivenApiConstants.*;

@Component
public class AivenPostgresPoolApiClient {

    private static final String SERVICE_DETAILS_PATH = "/project/{projectId}/service/{serviceName}";

    private static final Set<String> POOL_MODES = Set.of(
            "session",
            "transaction",
            "statement");

    private final RestClient restClient;

    public AivenPostgresPoolApiClient(

            @Qualifier("aivenRestClient") RestClient restClient) {

        this.restClient = restClient;
    }

    /**
     * Retrieve connection pools from service details.
     */
    public List<AivenPostgresPoolDto> getPools(

            String apiToken,
            String projectId,
            String serviceName) {

        AivenPostgresPoolListResponse response = restClient.get()

                .uri(uriBuilder -> uriBuilder

                        .path(SERVICE_DETAILS_PATH)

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
                        AivenPostgresPoolListResponse.class);

        if (response == null ||
                response.service() == null ||
                response.service().connectionPools() == null) {

            throw invalidResponse();
        }

        if (response.errors() != null &&
                !response.errors().isEmpty()) {

            throw invalidResponse();
        }

        if (!serviceName.equals(
                response.service().serviceName()) ||

                !"pg".equals(
                        response.service().serviceType())) {

            throw invalidResponse();
        }

        Set<String> names = new HashSet<>();

        for (AivenPostgresPoolDto pool : response.service().connectionPools()) {

            validatePool(pool);

            if (!names.add(pool.poolName())) {

                throw invalidResponse();
            }
        }

        return List.copyOf(
                response.service().connectionPools());
    }

    /**
     * Create a connection pool.
     */
    public AivenMessageResponse createPool(

            String apiToken,
            String projectId,
            String serviceName,
            AivenPostgresPoolCreateRequest request) {

        AivenMessageResponse response = restClient.post()

                .uri(
                        POSTGRES_CONNECTION_POOLS,
                        projectId,
                        serviceName)

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))

                .contentType(MediaType.APPLICATION_JSON)

                .body(request)

                .retrieve()

                .body(AivenMessageResponse.class);

        return validateMessage(response);
    }

    /**
     * Update a connection pool.
     */
    public AivenMessageResponse updatePool(

            String apiToken,
            String projectId,
            String serviceName,
            String poolName,
            AivenPostgresPoolUpdateRequest request) {

        AivenMessageResponse response = restClient.put()

                .uri(
                        POSTGRES_CONNECTION_POOL_DETAILS,
                        projectId,
                        serviceName,
                        poolName)

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))

                .contentType(MediaType.APPLICATION_JSON)

                .body(request)

                .retrieve()

                .body(AivenMessageResponse.class);

        return validateMessage(response);
    }

    /**
     * Delete a connection pool.
     */
    public AivenMessageResponse deletePool(

            String apiToken,
            String projectId,
            String serviceName,
            String poolName) {

        AivenMessageResponse response = restClient.delete()

                .uri(
                        POSTGRES_CONNECTION_POOL_DETAILS,
                        projectId,
                        serviceName,
                        poolName)

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))

                .retrieve()

                .body(AivenMessageResponse.class);

        return validateMessage(response);
    }

    private void validatePool(
            AivenPostgresPoolDto pool) {

        if (pool == null ||
                pool.poolName() == null ||
                pool.poolName().isBlank() ||
                pool.poolName().length() > 63 ||
                pool.database() == null ||
                pool.database().isBlank() ||
                pool.database().length() > 63 ||
                pool.poolMode() == null ||
                !POOL_MODES.contains(pool.poolMode()) ||
                pool.poolSize() == null ||
                pool.poolSize() < 1 ||
                pool.poolSize() > 10000 ||
                (pool.username() != null &&
                        pool.username().length() > 64)) {

            throw invalidResponse();
        }
    }

    private AivenMessageResponse validateMessage(
            AivenMessageResponse response) {

        if (response == null) {

            throw invalidResponse();
        }

        if (response.errors() != null &&
                !response.errors().isEmpty()) {

            throw new AivenApiException(
                    502,
                    "aiven_pool_operation_error",
                    "Aiven returned connection pool operation errors");
        }

        return response;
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
                "Invalid PostgreSQL connection pool response");
    }
}