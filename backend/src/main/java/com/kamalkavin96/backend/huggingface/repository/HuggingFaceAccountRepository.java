package com.kamalkavin96.backend.huggingface.repository;

import com.kamalkavin96.backend.huggingface.entity.HuggingFaceAccountEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface HuggingFaceAccountRepository extends JpaRepository<HuggingFaceAccountEntity, Long> {
    Optional<HuggingFaceAccountEntity> findByAccountId(String accountId);

    boolean existsByAccountId(String accountId);

    long deleteByAccountId(String accountId);
}
