package com.kamalkavin96.backend.aiven.entity;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "aiven_organizations")
@Getter
@Setter
@NoArgsConstructor
public class AivenOrganizationEntity extends AivenBaseEntity {
    @Column(name = "organization_id", nullable = false, unique = true)
    private String organizationId;

    private String organizationName;
    private String accountId;
    private String tier;
    // Aiven timestamps
    private Instant createTime;
    private Instant updateTime;
    // Synchronization
    private Instant syncedAt;
}
