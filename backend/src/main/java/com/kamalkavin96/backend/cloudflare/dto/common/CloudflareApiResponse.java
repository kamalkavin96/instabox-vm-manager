package com.kamalkavin96.backend.cloudflare.dto.common;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record CloudflareApiResponse<T>(

        Boolean success,
        T result,
        List<ApiError> errors,
        List<ApiMessage> messages,
        @JsonProperty("result_info")
        ResultInfo resultInfo
    ) {
        @JsonIgnoreProperties(ignoreUnknown = true)
        public record ApiError(

                Integer code,
                String message
            ) {}

        @JsonIgnoreProperties(ignoreUnknown = true)
        public record ApiMessage(

                Integer code,
                String message
            ) {}

        @JsonIgnoreProperties(ignoreUnknown = true)
        public record ResultInfo(

                Integer page,
                @JsonProperty("per_page")
                Integer perPage,

                Integer count,
                @JsonProperty("total_count")
                Long totalCount,

                @JsonProperty("total_pages")
                Integer totalPages,

                String cursor
            ) {}
}
