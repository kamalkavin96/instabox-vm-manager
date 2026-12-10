package com.kamalkavin96.backend.aiven.client.kafka;

import com.kamalkavin96.backend.aiven.dto.client.kafka.request.AivenKafkaNativeAclCreateRequest;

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
public class AivenKafkaNativeAclApiClient {

    private final RestClient restClient;

    public AivenKafkaNativeAclApiClient(

            @Qualifier("aivenRestClient") RestClient restClient) {

        this.restClient = restClient;
    }

    /**
     * Retrieve all native Kafka ACLs.
     */
    public List<AivenKafkaNativeAclDto> getAcls(
            String apiToken,
            String projectId,
            String serviceName) {

        var response = restClient.get()

                .uri(
                        KAFKA_NATIVE_ACLS,
                        projectId,
                        serviceName)

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))

                .retrieve()

                .body(AivenKafkaNativeAclListResponse.class);

        if (response == null) {

            throw invalidResponse();
        }

        validateErrors(response.errors());

        if (response.kafkaAcl() == null) {

            throw invalidResponse();
        }

        Set<String> ids = new HashSet<>();

        for (var acl : response.kafkaAcl()) {

            validateAcl(acl);

            if (!ids.add(acl.id())) {

                throw invalidResponse();
            }
        }

        return List.copyOf(response.kafkaAcl());
    }

    /**
     * Retrieve an individual native Kafka ACL.
     */
    public AivenKafkaNativeAclDto getAcl(
            String apiToken,
            String projectId,
            String serviceName,
            String aclId) {

        var response = restClient.get()

                .uri(
                        KAFKA_NATIVE_ACL_DETAILS,
                        projectId,
                        serviceName,
                        aclId)

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))

                .retrieve()

                .body(AivenKafkaNativeAclApiResponse.class);

        var acl = validateResponse(response);

        if (!aclId.equals(acl.id())) {

            throw invalidResponse();
        }

        return acl;
    }

    /**
     * Create a native Kafka ACL.
     */
    public AivenKafkaNativeAclDto createAcl(
            String apiToken,
            String projectId,
            String serviceName,
            AivenKafkaNativeAclCreateRequest request) {

        var response = restClient.post()

                .uri(
                        KAFKA_NATIVE_ACLS,
                        projectId,
                        serviceName)

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))

                .contentType(MediaType.APPLICATION_JSON)

                .body(request)

                .retrieve()

                .body(AivenKafkaNativeAclApiResponse.class);

        return validateResponse(response);
    }

    /**
     * Delete a native Kafka ACL by provider ID.
     */
    public void deleteAcl(
            String apiToken,
            String projectId,
            String serviceName,
            String aclId) {

        var response = restClient.delete()

                .uri(
                        KAFKA_NATIVE_ACL_DETAILS,
                        projectId,
                        serviceName,
                        aclId)

                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))

                .retrieve()

                .toEntity(AivenMessageResponse.class);

        if (response.getBody() == null) {

            if (response.getStatusCode().value() == 204) {

                return;
            }

            throw invalidResponse();
        }

        validateErrors(response.getBody().errors());
    }

    private AivenKafkaNativeAclDto validateResponse(
            AivenKafkaNativeAclApiResponse response) {

        if (response == null) {

            throw invalidResponse();
        }

        validateErrors(response.errors());

        validateAcl(response.acl());

        return response.acl();
    }

    private void validateAcl(
            AivenKafkaNativeAclDto acl) {

        if (acl == null

                || isMissing(acl.id())

                || isMissing(acl.principal())

                || isMissing(acl.host())

                || isMissing(acl.resourceType())

                || isMissing(acl.resourceName())

                || isMissing(acl.patternType())

                || isMissing(acl.operation())

                || isMissing(acl.permissionType())) {

            throw invalidResponse();
        }
    }

    private boolean isMissing(String value) {

        return value == null || value.isBlank();
    }

    private void validateErrors(
            List<AivenErrorDto> errors) {

        if (errors != null && !errors.isEmpty()) {

            throw new AivenApiException(

                    502,

                    "aiven_native_acl_error",

                    "Aiven returned native Kafka ACL errors");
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

                "Invalid native Kafka ACL response");
    }
}