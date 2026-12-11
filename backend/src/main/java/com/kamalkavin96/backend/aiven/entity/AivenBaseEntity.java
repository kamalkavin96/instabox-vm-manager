package com.kamalkavin96.backend.aiven.entity;

import java.time.Instant;
import java.util.UUID;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.annotations.SourceType;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AccessLevel;

@MappedSuperclass
@Getter
@Setter
@NoArgsConstructor
public abstract class AivenBaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(nullable = false, updatable = false)
    @Setter(AccessLevel.NONE)
    private UUID id;

    @CreationTimestamp(source = SourceType.DB)
    @Column(nullable = false, updatable = false)
    @Setter(AccessLevel.NONE)
    private Instant createdAt;

    @UpdateTimestamp(source = SourceType.DB)
    @Column(nullable = false)
    @Setter(AccessLevel.NONE)
    private Instant updatedAt;
}