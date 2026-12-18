package com.kamalkavin96.backend.aiven.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AivenAccountSummaryResponse {
    private UUID id;
    private String userId;
    private String realName;
    private String email;
    private String state;
    private String tenant;
    private String country;
    private String department;
    private String jobTitle;
    private Boolean tokenConfigured;
    private Instant createTime;
    private Instant createdAt;
    private Instant updatedAt;
}
