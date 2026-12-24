package com.kamalkavin96.backend.huggingface.repository;

import com.kamalkavin96.backend.huggingface.entity.HuggingFaceBucketEntity;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface HuggingFaceBucketRepository extends JpaRepository<HuggingFaceBucketEntity, Long> {
    List<HuggingFaceBucketEntity> findByAccountId(String accountId);

    Optional<HuggingFaceBucketEntity> findByAccountIdAndBucketId(String accountId, String bucketId);

    boolean existsByAccountIdAndBucketId(String accountId, String bucketId);

    long countByAccountId(String accountId);

    long deleteByAccountId(String accountId);

    long deleteByAccountIdAndBucketId(String accountId, String bucketId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(value = "UPDATE huggingface_buckets SET manager_alias = :alias, manager_description = :description " +
            "WHERE account_id = :accountId AND bucket_id = :resourceId", nativeQuery = true)
    int updateManagerInfo(@Param("accountId") String accountId, @Param("resourceId") String resourceId,
                          @Param("alias") String alias, @Param("description") String description);

    List<HuggingFaceBucketEntity> findByAccountIdAndInternalId(String accountId, String internalId);
}
