package com.kamalkavin96.backend.aiven.client;

import com.kamalkavin96.backend.aiven.dto.client.response.AivenOrganizationListResponse;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class AivenOrganizationApiClient {
    private static final String AUTH_PREFIX = "aivenv1 ";
    private static final String ORG_DETAIL_URL = "/organizations";
    private final RestClient restClient;

    public AivenOrganizationApiClient(
            @Qualifier("aivenRestClient")
            RestClient restClient
    ) {
        this.restClient = restClient;
    }

    public AivenOrganizationListResponse getOrganizationByToken(String apiToken) {
        return restClient
                .get()
                .uri(ORG_DETAIL_URL)
                .header(HttpHeaders.AUTHORIZATION, AUTH_PREFIX + apiToken)
                .accept(MediaType.APPLICATION_JSON)
                .retrieve()
                .body(AivenOrganizationListResponse.class);
    }
}
