package com.kamalkavin96.backend.huggingface.repository;

import com.kamalkavin96.backend.huggingface.entity.HuggingFaceSpaceEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface HuggingFaceSpaceRepository extends JpaRepository<HuggingFaceSpaceEntity, Long> {
    List<HuggingFaceSpaceEntity> findByAccountId(String accountId);

    Optional<HuggingFaceSpaceEntity> findByAccountIdAndSpaceId(String accountId, String spaceId);

    List<HuggingFaceSpaceEntity> findByAccountIdAndStage(String accountId, String stage);

    long countByAccountId(String accountId);

    long deleteByAccountId(String accountId);

    @org.springframework.transaction.annotation.Transactional
    long deleteByAccountIdAndSpaceId(String accountId, String spaceId);
}
