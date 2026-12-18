package com.kamalkavin96.backend.aiven.client;

import com.kamalkavin96.backend.aiven.dto.client.response.AivenAccountDetailResponse;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class AivenAccountApiClient {
    private static final String AUTH_PREFIX = "aivenv1 ";
    private static final String ACCOUNT_DETAIL_URL = "/me";
    private final RestClient restClient;

    public AivenAccountApiClient(
            @Qualifier("aivenRestClient")
            RestClient restClient
    ) {
        this.restClient = restClient;
    }

    public AivenAccountDetailResponse getAccountByToken(String apiToken) {
        return restClient
                .get()
                .uri(ACCOUNT_DETAIL_URL)
                .header(HttpHeaders.AUTHORIZATION, AUTH_PREFIX + apiToken)
                .accept(MediaType.APPLICATION_JSON)
                .retrieve()
                .body(AivenAccountDetailResponse.class);
    }
}
