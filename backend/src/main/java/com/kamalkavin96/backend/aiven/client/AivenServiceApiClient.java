package com.kamalkavin96.backend.aiven.client;

import com.kamalkavin96.backend.aiven.dto.client.response.AivenServiceListResponse;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class AivenServiceApiClient {
    private static final String AUTH_PREFIX = "aivenv1 ";
    private static final String SERVICE_LIST_URL = "/project/{projectId}/service";
    private final RestClient restClient;

    public AivenServiceApiClient(
            @Qualifier("aivenRestClient")
            RestClient restClient
    ) {
        this.restClient = restClient;
    }

    public AivenServiceListResponse getServicesByProjectId(String apiToken, String projectId, boolean includeSecrets) {
        return restClient
                .get()
                .uri(uriBuilder ->
                        uriBuilder
                                .path(SERVICE_LIST_URL)
                                .queryParam("include_secrets", includeSecrets)
                                .build(projectId))
                .header(HttpHeaders.AUTHORIZATION, AUTH_PREFIX + apiToken)
                .accept(MediaType.APPLICATION_JSON)
                .retrieve()
                .body(AivenServiceListResponse.class);
    }
}
