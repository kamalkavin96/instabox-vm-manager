package com.kamalkavin96.backend.aiven.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.kamalkavin96.backend.aiven.entity.AivenAccountEntity;

public interface AivenAccountRepository
        extends JpaRepository<AivenAccountEntity, UUID> {

    Optional<AivenAccountEntity> findByUserId(String userId);

    boolean existsByUserId(String userId);

    long deleteByUserId(String userId);
}