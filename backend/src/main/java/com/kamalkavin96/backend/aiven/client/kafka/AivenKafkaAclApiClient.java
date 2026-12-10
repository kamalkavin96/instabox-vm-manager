package com.kamalkavin96.backend.aiven.client.kafka;

import com.kamalkavin96.backend.aiven.dto.client.kafka.request.AivenKafkaAclCreateRequest;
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
public class AivenKafkaAclApiClient {

    private final RestClient restClient;

    private static final Set<String> PERMISSIONS =
            Set.of("read", "write", "readwrite", "admin");

    public AivenKafkaAclApiClient(
            @Qualifier("aivenRestClient")
            RestClient restClient) {

        this.restClient = restClient;
    }

    /**
     * Retrieve Aiven-style Kafka ACLs.
     */
    public List<AivenKafkaAclDto> getAcls(
            String apiToken,
            String projectId,
            String serviceName) {

        var response = restClient.get()

                .uri(
                        KAFKA_ACLS,
                        projectId,
                        serviceName
                )

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken)
                )

                .retrieve()

                .body(AivenKafkaAclListResponse.class);

        return validateResponse(response);
    }

    /**
     * Create a Kafka ACL entry.
     */
    public List<AivenKafkaAclDto> createAcl(
            String apiToken,
            String projectId,
            String serviceName,
            AivenKafkaAclCreateRequest request) {

        var response = restClient.post()

                .uri(
                        KAFKA_ACLS,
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

                .body(AivenKafkaAclListResponse.class);

        return validateResponse(response);
    }

    /**
     * Delete a Kafka ACL entry.
     */
    public AivenMessageResponse deleteAcl(
            String apiToken,
            String projectId,
            String serviceName,
            String aclId) {

        var response = restClient.delete()

                .uri(
                        KAFKA_ACL_DETAILS,
                        projectId,
                        serviceName,
                        aclId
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

    private List<AivenKafkaAclDto> validateResponse(
            AivenKafkaAclListResponse response) {

        if (response == null) {

            throw invalidResponse();
        }

        validateErrors(response.errors());

        if (response.acl() == null) {

            throw invalidResponse();
        }

        Set<String> aclIds = new HashSet<>();

        for (AivenKafkaAclDto acl : response.acl()) {

            if (acl == null
                    || acl.aclId() == null
                    || acl.aclId().isBlank()
                    || acl.aclId().length() > 255
                    || acl.username() == null
                    || acl.username().isBlank()
                    || acl.username().length() > 64
                    || acl.topic() == null
                    || acl.topic().isBlank()
                    || acl.topic().length() > 249
                    || acl.permission() == null
                    || !PERMISSIONS.contains(acl.permission())
                    || !aclIds.add(acl.aclId())) {

                throw invalidResponse();
            }
        }

        return response.acl();
    }

    private void validateErrors(
            List<AivenErrorDto> errors) {

        if (errors != null && !errors.isEmpty()) {

            throw new AivenApiException(
                    502,
                    "aiven_kafka_acl_error",
                    "Aiven returned Kafka ACL errors"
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
                "Invalid Aiven Kafka ACL response"
        );
    }
}