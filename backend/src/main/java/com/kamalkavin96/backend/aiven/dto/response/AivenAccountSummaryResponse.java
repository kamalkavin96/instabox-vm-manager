package com.kamalkavin96.backend.aiven.dto.response;

import java.time.Instant;
import java.util.UUID;

import lombok.Getter;
import lombok.Setter;
import lombok.Builder;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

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