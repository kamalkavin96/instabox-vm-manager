package com.kamalkavin96.backend.instabox.client;

import com.kamalkavin96.backend.instabox.dto.client.response.accounts.InstaboxMeResponseDto;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class InstaboxAccountApiClient {
    private final RestClient instaboxRestClient;

    public InstaboxAccountApiClient(
            @Qualifier("instaboxRestClient")
            RestClient instaboxRestClient
    ) {
        this.instaboxRestClient = instaboxRestClient;
    }

    public InstaboxMeResponseDto getCurrentUser(String apiKey) {
        return instaboxRestClient
                .get()
                .uri("/me")
                .header("X-API-Key", apiKey)
                .retrieve()
                .body(InstaboxMeResponseDto.class);
    }
}
