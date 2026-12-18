package com.kamalkavin96.backend.huggingface.dto.response.inference;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record HuggingFaceChatResponseDto(

        String id,
        String object,
        Long created,
        String model,
        List<Choice> choices,
        Usage usage
    ) {
        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Choice(

                Integer index,
                Message message,
                @JsonProperty("finish_reason")
                String finishReason
            ) {}

        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Message(

                String role,
                String content
            ) {}

        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Usage(

                @JsonProperty("prompt_tokens")
                Integer promptTokens,

                @JsonProperty("completion_tokens")
                Integer completionTokens,

                @JsonProperty("total_tokens")
                Integer totalTokens
            ) {}
}
