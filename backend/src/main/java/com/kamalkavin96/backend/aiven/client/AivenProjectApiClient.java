package com.kamalkavin96.backend.aiven.client;

import com.kamalkavin96.backend.aiven.dto.client.response.AivenProjectListResponse;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class AivenProjectApiClient {
    private static final String AUTH_PREFIX = "aivenv1 ";
    private static final String PROJECT_LIST_URL = "/organization/{organizationId}/projects";
    private final RestClient restClient;

    public AivenProjectApiClient(
            @Qualifier("aivenRestClient")
            RestClient restClient
    ) {
        this.restClient = restClient;
    }

    public AivenProjectListResponse getProjectsByOrganizationId(String apiToken, String organizationId) {
        return restClient
                .get()
                .uri(PROJECT_LIST_URL, organizationId)
                .header(HttpHeaders.AUTHORIZATION, AUTH_PREFIX + apiToken)
                .accept(MediaType.APPLICATION_JSON)
                .retrieve()
                .body(AivenProjectListResponse.class);
    }
}
