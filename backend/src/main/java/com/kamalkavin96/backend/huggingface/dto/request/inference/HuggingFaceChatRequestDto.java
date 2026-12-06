package com.kamalkavin96.backend.huggingface.dto.request.inference;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record HuggingFaceChatRequestDto(

        String model,
        List<Message> messages,

        @JsonProperty("max_tokens")
        Integer maxTokens,

        Double temperature,
        Boolean stream

) {

    public record Message(

            String role,
            String content

    ) {}
}