package com.kamalkavin96.backend.aiven.dto.client.response;

import java.time.Instant;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Data;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class AivenAccountDetailResponse {

    @JsonProperty("user")
    private UserDetails user;

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class UserDetails {

        @JsonProperty("real_name")
        private String realName;

        @JsonProperty("user")
        private String email;

        @JsonProperty("user_id")
        private String userId;

        @JsonProperty("state")
        private String state;

        @JsonProperty("tenant")
        private String tenant;

        @JsonProperty("create_time")
        private Instant createTime;

        @JsonProperty("country")
        private String country;

        @JsonProperty("department")
        private String department;

        @JsonProperty("job_title")
        private String jobTitle;
    }
}