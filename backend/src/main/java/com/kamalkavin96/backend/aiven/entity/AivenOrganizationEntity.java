package com.kamalkavin96.backend.aiven.entity;

import java.time.Instant;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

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