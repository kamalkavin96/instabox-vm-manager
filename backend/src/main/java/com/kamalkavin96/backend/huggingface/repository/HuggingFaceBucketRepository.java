package com.kamalkavin96.backend.huggingface.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.kamalkavin96.backend.huggingface.entity.HuggingFaceBucketEntity;

public interface HuggingFaceBucketRepository
        extends JpaRepository<HuggingFaceBucketEntity, Long> {

    List<HuggingFaceBucketEntity> findByAccountId(
            String accountId
    );

    Optional<HuggingFaceBucketEntity> findByAccountIdAndBucketId(
            String accountId,
            String bucketId
    );

    boolean existsByAccountIdAndBucketId(
            String accountId,
            String bucketId
    );

    long countByAccountId(
            String accountId
    );

    long deleteByAccountId(
            String accountId
    );

    long deleteByAccountIdAndBucketId(
            String accountId,
            String bucketId
    );
}