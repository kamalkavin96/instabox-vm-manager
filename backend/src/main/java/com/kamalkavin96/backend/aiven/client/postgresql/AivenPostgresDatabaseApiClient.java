package com.kamalkavin96.backend.aiven.client.postgresql;

import com.kamalkavin96.backend.aiven.dto.client.postgresql.request.AivenPostgresDatabaseCreateRequest;

import com.kamalkavin96.backend.aiven.dto.client.postgresql.response.AivenPostgresDatabaseDto;
import com.kamalkavin96.backend.aiven.dto.client.postgresql.response.AivenPostgresDatabaseListResponse;

import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;
import com.kamalkavin96.backend.aiven.exception.AivenApiException;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static com.kamalkavin96.backend.aiven.constants.AivenApiConstants.*;

@Component
public class AivenPostgresDatabaseApiClient {

    private static final int PAGE_SIZE = 250;

    private static final int MAX_PAGES = 1000;

    private final RestClient restClient;

    public AivenPostgresDatabaseApiClient(

            @Qualifier("aivenRestClient") RestClient restClient) {

        this.restClient = restClient;
    }

    /**
     * Retrieve all logical databases using pagination.
     */
    public List<AivenPostgresDatabaseDto> getDatabases(

            String apiToken,

            String projectId,

            String serviceName) {

        List<AivenPostgresDatabaseDto> databases = new ArrayList<>();

        Set<String> visitedCursors = new HashSet<>();

        Set<String> databaseNames = new HashSet<>();

        String cursor = null;

        for (int page = 0; page < MAX_PAGES; page++) {

            AivenPostgresDatabaseListResponse response = getDatabasePage(
                    apiToken,
                    projectId,
                    serviceName,
                    cursor);

            for (AivenPostgresDatabaseDto database : response.databases()) {

                if (database == null ||
                        database.databaseName() == null ||
                        database.databaseName().isBlank()) {

                    throw invalidResponse();
                }

                if (!databaseNames.add(
                        database.databaseName())) {

                    throw new AivenApiException(
                            502,
                            "duplicate_database",
                            "Duplicate database received during pagination");
                }

                databases.add(database);
            }

            cursor = response.next();

            if (cursor == null || cursor.isBlank()) {

                return List.copyOf(databases);
            }

            if (!visitedCursors.add(cursor)) {

                throw new AivenApiException(
                        502,
                        "invalid_pagination_cursor",
                        "Repeated database pagination cursor");
            }
        }

        throw new AivenApiException(
                502,
                "pagination_limit_exceeded",
                "Database pagination limit exceeded");
    }

    /**
     * Retrieve a single database page.
     */
    private AivenPostgresDatabaseListResponse getDatabasePage(

            String apiToken,

            String projectId,

            String serviceName,

            String cursor) {

        AivenPostgresDatabaseListResponse response = restClient.get()

                .uri(uriBuilder -> {

                    uriBuilder
                            .path(POSTGRES_DATABASES)
                            .queryParam(
                                    "maxItems",
                                    PAGE_SIZE);

                    if (cursor != null) {

                        uriBuilder.queryParam(
                                "after",
                                cursor);
                    }

                    return uriBuilder.build(
                            projectId,
                            serviceName);
                })

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))

                .retrieve()

                .body(
                        AivenPostgresDatabaseListResponse.class);

        if (response == null ||
                response.databases() == null) {

            throw invalidResponse();
        }

        if (response.errors() != null &&
                !response.errors().isEmpty()) {

            throw new AivenApiException(
                    502,
                    "aiven_database_listing_error",
                    "Aiven returned database listing errors");
        }

        return response;
    }

    /**
     * Create a logical PostgreSQL database.
     */
    public AivenMessageResponse createDatabase(

            String apiToken,

            String projectId,

            String serviceName,

            AivenPostgresDatabaseCreateRequest request) {

        AivenMessageResponse response = restClient.post()

                .uri(
                        POSTGRES_DATABASES,
                        projectId,
                        serviceName)

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))

                .contentType(
                        MediaType.APPLICATION_JSON)

                .body(request)

                .retrieve()

                .body(AivenMessageResponse.class);

        return validateMessage(response);
    }

    /**
     * Permanently delete a logical PostgreSQL database.
     */
    public AivenMessageResponse deleteDatabase(

            String apiToken,

            String projectId,

            String serviceName,

            String databaseName) {

        AivenMessageResponse response = restClient.delete()

                .uri(
                        POSTGRES_DATABASE_DETAILS,
                        projectId,
                        serviceName,
                        databaseName)

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))

                .retrieve()

                .body(AivenMessageResponse.class);

        return validateMessage(response);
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
                    "aiven_database_operation_error",
                    "Aiven returned database operation errors");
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
                "Invalid PostgreSQL database response received");
    }
}