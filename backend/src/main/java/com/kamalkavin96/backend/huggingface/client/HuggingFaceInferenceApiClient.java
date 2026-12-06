package com.kamalkavin96.backend.huggingface.client;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.kamalkavin96.backend.huggingface.dto.request.inference.HuggingFaceChatRequestDto;
import com.kamalkavin96.backend.huggingface.dto.response.inference.HuggingFaceChatResponseDto;

@Component
public class HuggingFaceInferenceApiClient {

    private final RestClient restClient;

    public HuggingFaceInferenceApiClient(
            @Qualifier("huggingFaceInferenceRestClient")
            RestClient restClient) {

        this.restClient = restClient;
    }

    public HuggingFaceChatResponseDto chatCompletion(
            String apiKey,
            HuggingFaceChatRequestDto request) {

        if (Boolean.TRUE.equals(request.stream())) {
            throw new IllegalArgumentException(
                    "Streaming is not supported by this method"
            );
        }

        return restClient.post()
                .uri("/v1/chat/completions")
                .headers(headers -> headers.setBearerAuth(apiKey))
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(HuggingFaceChatResponseDto.class);
    }
}