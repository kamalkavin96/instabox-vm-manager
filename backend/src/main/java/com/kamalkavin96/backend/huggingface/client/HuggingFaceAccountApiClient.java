package com.kamalkavin96.backend.huggingface.client;

import com.kamalkavin96.backend.huggingface.dto.response.account.HuggingFaceAccountResponseDto;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class HuggingFaceAccountApiClient {
    private final RestClient restClient;

    public HuggingFaceAccountApiClient(
            @Qualifier("huggingFaceRestClient")
            RestClient restClient
    ) {
        this.restClient = restClient;
    }

    public HuggingFaceAccountResponseDto getCurrentUser(String apiKey) {
        return restClient
                .get()
                .uri("/api/whoami-v2")
                .headers(headers -> headers.setBearerAuth(apiKey))
                .retrieve()
                .body(HuggingFaceAccountResponseDto.class);
    }
}
