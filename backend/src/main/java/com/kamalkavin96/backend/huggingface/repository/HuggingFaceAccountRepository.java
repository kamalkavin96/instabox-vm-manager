package com.kamalkavin96.backend.huggingface.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.kamalkavin96.backend.huggingface.entity.HuggingFaceAccountEntity;

public interface HuggingFaceAccountRepository extends JpaRepository<HuggingFaceAccountEntity, Long> {

    Optional<HuggingFaceAccountEntity> findByAccountId(String accountId);

    boolean existsByAccountId(String accountId);

    long deleteByAccountId(String accountId);
    
}