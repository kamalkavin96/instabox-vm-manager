package com.kamalkavin96.backend.aiven.entity;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(
    name = "aiven_account_organizations",
    uniqueConstraints = {
        @UniqueConstraint( name = "uk_aiven_account_org", columnNames = {"user_id", "organization_id"})
    },
    indexes = {
        @Index(name = "idx_aiven_acc_org", columnList = "organization_id")
    }
)
@Getter
@Setter
@NoArgsConstructor
public class AivenAccountOrganizationEntity extends AivenBaseEntity {
    @Column(name = "user_id", nullable = false)
    private String userId;

    @Column(name = "organization_id", nullable = false)
    private String organizationId;

    private Instant syncedAt;
}
