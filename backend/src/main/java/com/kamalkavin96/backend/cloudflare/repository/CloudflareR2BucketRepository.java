package com.kamalkavin96.backend.cloudflare.repository;

import com.kamalkavin96.backend.cloudflare.entity.CloudflareR2BucketEntity;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CloudflareR2BucketRepository extends JpaRepository<CloudflareR2BucketEntity, Long> {
    Optional<CloudflareR2BucketEntity> findByAccountIdAndBucketName(String accountId, String bucketName);

    List<CloudflareR2BucketEntity> findByAccountId(String accountId);

    void deleteByAccountIdAndBucketName(String accountId, String bucketName);
}
