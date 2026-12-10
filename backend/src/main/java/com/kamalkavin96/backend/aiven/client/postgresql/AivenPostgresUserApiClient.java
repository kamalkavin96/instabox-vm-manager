package com.kamalkavin96.backend.aiven.client.postgresql;

import com.kamalkavin96.backend.aiven.dto.client.postgresql.request.*;
import com.kamalkavin96.backend.aiven.dto.client.postgresql.response.*;

import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;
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
public class AivenPostgresUserApiClient {

    private static final String SERVICE_DETAILS_PATH =
            "/project/{projectId}/service/{serviceName}";

    private final RestClient restClient;

    public AivenPostgresUserApiClient(

            @Qualifier("aivenRestClient")
            RestClient restClient) {

        this.restClient = restClient;
    }

    /**
     * Retrieve users from service details.
     */
    public List<AivenPostgresUserDto> getUsers(

            String apiToken,
            String projectId,
            String serviceName) {

        AivenPostgresUserApiResponse.ServiceDetails response =
                restClient.get()

                        .uri(uriBuilder -> uriBuilder

                                .path(SERVICE_DETAILS_PATH)

                                .queryParam(
                                        "include_secrets",
                                        false
                                )

                                .build(
                                        projectId,
                                        serviceName
                                )
                        )

                        .header(
                                HttpHeaders.AUTHORIZATION,
                                authorization(apiToken)
                        )

                        .retrieve()

                        .body(
                                AivenPostgresUserApiResponse
                                        .ServiceDetails.class
                        );

        if (response == null ||
                response.service() == null ||
                response.service().users() == null) {

            throw invalidResponse();
        }

        validateErrors(response.errors());

        Set<String> usernames = new HashSet<>();

        for (AivenPostgresUserDto user :
                response.service().users()) {

            validateUser(user);

            if (!usernames.add(user.username())) {

                throw invalidResponse();
            }
        }

        return List.copyOf(response.service().users());
    }

    /**
     * Retrieve a single user.
     */
    public AivenPostgresUserDto getUser(

            String apiToken,
            String projectId,
            String serviceName,
            String username) {

        var response = restClient.get()

                .uri(
                        POSTGRES_USER_DETAILS,
                        projectId,
                        serviceName,
                        username
                )

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken)
                )

                .retrieve()

                .body(
                        AivenPostgresUserApiResponse.Single.class
                );

        return validateSingle(response, username);
    }

    /**
     * Create a PostgreSQL user.
     */
    public AivenPostgresUserDto createUser(

            String apiToken,
            String projectId,
            String serviceName,
            AivenPostgresUserCreateRequest request) {

        var response = restClient.post()

                .uri(
                        POSTGRES_USERS,
                        projectId,
                        serviceName
                )

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken)
                )

                .contentType(MediaType.APPLICATION_JSON)

                .body(request)

                .retrieve()

                .body(
                        AivenPostgresUserApiResponse.Single.class
                );

        return validateSingle(
                response,
                request.username()
        );
    }

    /**
     * Reset or change a user password.
     */
    public void resetPassword(

            String apiToken,
            String projectId,
            String serviceName,
            String username,
            AivenPostgresUserPasswordRequest request) {

        AivenMessageResponse response =
                restClient.put()

                        .uri(
                                POSTGRES_USER_DETAILS,
                                projectId,
                                serviceName,
                                username
                        )

                        .header(
                                HttpHeaders.AUTHORIZATION,
                                authorization(apiToken)
                        )

                        .contentType(MediaType.APPLICATION_JSON)

                        .body(request)

                        .retrieve()

                        .body(AivenMessageResponse.class);

        if (response == null) {

            throw invalidResponse();
        }

        validateErrors(response.errors());
    }

    /**
     * Delete a PostgreSQL user.
     */
    public AivenMessageResponse deleteUser(

            String apiToken,
            String projectId,
            String serviceName,
            String username) {

        AivenMessageResponse response =
                restClient.delete()

                        .uri(
                                POSTGRES_USER_DETAILS,
                                projectId,
                                serviceName,
                                username
                        )

                        .header(
                                HttpHeaders.AUTHORIZATION,
                                authorization(apiToken)
                        )

                        .retrieve()

                        .body(AivenMessageResponse.class);

        if (response == null) {

            throw invalidResponse();
        }

        validateErrors(response.errors());

        return response;
    }

    private AivenPostgresUserDto validateSingle(

            AivenPostgresUserApiResponse.Single response,
            String expectedUsername) {

        if (response == null) {

            throw invalidResponse();
        }

        validateErrors(response.errors());

        validateUser(response.user());

        if (!expectedUsername.equals(
                response.user().username())) {

            throw invalidResponse();
        }

        return response.user();
    }

    private void validateUser(AivenPostgresUserDto user) {

        if (user == null ||
                user.username() == null ||
                user.username().isBlank() ||
                user.username().length() > 255) {

            throw invalidResponse();
        }
    }

    private void validateErrors(List<AivenErrorDto> errors) {

        if (errors != null && !errors.isEmpty()) {

            throw new AivenApiException(
                    502,
                    "aiven_user_operation_error",
                    "Aiven returned user operation errors"
            );
        }
    }

    private String authorization(String apiToken) {

        if (apiToken == null || apiToken.isBlank()) {

            throw new AivenApiException(
                    400,
                    "missing_api_token",
                    "Aiven API token is required"
            );
        }

        return AUTH_PREFIX + apiToken;
    }

    private AivenApiException invalidResponse() {

        return new AivenApiException(
                502,
                "invalid_aiven_response",
                "Invalid PostgreSQL user response"
        );
    }
}