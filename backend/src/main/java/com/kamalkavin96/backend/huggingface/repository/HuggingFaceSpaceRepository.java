package com.kamalkavin96.backend.huggingface.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.kamalkavin96.backend.huggingface.entity.HuggingFaceSpaceEntity;

public interface HuggingFaceSpaceRepository
        extends JpaRepository<HuggingFaceSpaceEntity, Long> {

    List<HuggingFaceSpaceEntity> findByAccountId(
            String accountId);

    Optional<HuggingFaceSpaceEntity> findByAccountIdAndSpaceId(
            String accountId,
            String spaceId);

    List<HuggingFaceSpaceEntity> findByAccountIdAndStage(
            String accountId,
            String stage);

    long countByAccountId(String accountId);

    long deleteByAccountId(String accountId);

    long deleteByAccountIdAndSpaceId(
            String accountId,
            String spaceId);
}