package com.kamalkavin96.backend.aiven.client.kafka;

import com.kamalkavin96.backend.aiven.dto.client.kafka.request.AivenKafkaUserCreateRequest;
import com.kamalkavin96.backend.aiven.dto.client.kafka.response.*;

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
public class AivenKafkaUserApiClient {

    private final RestClient restClient;

    public AivenKafkaUserApiClient(

            @Qualifier("aivenRestClient") RestClient restClient) {

        this.restClient = restClient;
    }

    /**
     * Retrieve Kafka service users.
     */
    public List<AivenKafkaUserDto> getUsers(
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

                .body(
                        AivenKafkaUserApiResponse.ServiceDetails.class);

        if (response == null) {

            throw invalidResponse();
        }

        validateErrors(response.errors());

        var service = response.service();

        if (service == null
                || service.users() == null
                || !"kafka".equals(service.serviceType())
                || !serviceName.equals(service.serviceName())) {

            throw invalidResponse();
        }

        if (service.project() != null
                && !projectId.equals(service.project())) {

            throw invalidResponse();
        }

        Set<String> usernames = new HashSet<>();

        for (AivenKafkaUserDto user : service.users()) {

            validateUser(user);

            if (!usernames.add(user.username())) {

                throw invalidResponse();
            }
        }

        return service.users();
    }

    /**
     * Retrieve individual user metadata.
     */
    public AivenKafkaUserDto getUser(
            String apiToken,
            String projectId,
            String serviceName,
            String username) {

        var response = restClient.get()

                .uri(
                        KAFKA_USER_DETAILS,
                        projectId,
                        serviceName,
                        username)

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))

                .retrieve()

                .body(
                        AivenKafkaUserApiResponse.Single.class);

        return validateSingle(response, username);
    }

    /**
     * Create a Kafka service user.
     */
    public AivenKafkaUserDto createUser(
            String apiToken,
            String projectId,
            String serviceName,
            AivenKafkaUserCreateRequest request) {

        var response = restClient.post()

                .uri(
                        KAFKA_USERS,
                        projectId,
                        serviceName)

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))

                .contentType(MediaType.APPLICATION_JSON)

                .body(request)

                .retrieve()

                .body(
                        AivenKafkaUserApiResponse.Single.class);

        return validateSingle(
                response,
                request.username());
    }

    /**
     * Delete a Kafka service user.
     */
    public AivenMessageResponse deleteUser(
            String apiToken,
            String projectId,
            String serviceName,
            String username) {

        var response = restClient.delete()

                .uri(
                        KAFKA_USER_DETAILS,
                        projectId,
                        serviceName,
                        username)

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))

                .retrieve()

                .body(AivenMessageResponse.class);

        if (response == null) {

            throw invalidResponse();
        }

        validateErrors(response.errors());

        return response;
    }

    private AivenKafkaUserDto validateSingle(
            AivenKafkaUserApiResponse.Single response,
            String username) {

        if (response == null) {

            throw invalidResponse();
        }

        validateErrors(response.errors());

        validateUser(response.user());

        if (!username.equals(response.user().username())) {

            throw invalidResponse();
        }

        return response.user();
    }

    private void validateUser(AivenKafkaUserDto user) {

        if (user == null
                || user.username() == null
                || user.username().isBlank()
                || user.username().length() > 64) {

            throw invalidResponse();
        }
    }

    private void validateErrors(List<AivenErrorDto> errors) {

        if (errors != null && !errors.isEmpty()) {

            throw new AivenApiException(
                    502,
                    "aiven_kafka_user_error",
                    "Aiven returned Kafka user errors");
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
                "Invalid Aiven Kafka user response");
    }
}