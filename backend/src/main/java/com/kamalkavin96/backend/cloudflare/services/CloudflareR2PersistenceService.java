package com.kamalkavin96.backend.cloudflare.services;

import com.kamalkavin96.backend.cloudflare.dto.response.r2.CloudflareR2BucketResponse;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareAccountEntity;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareR2BucketEntity;
import com.kamalkavin96.backend.cloudflare.mapper.CloudflareR2BucketMapper;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareAccountRepository;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareR2BucketRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@Service
@RequiredArgsConstructor
public class CloudflareR2PersistenceService {
    private final CloudflareR2BucketRepository r2BucketRepository;
    private final CloudflareAccountRepository accountRepository;

    @Transactional
    public CloudflareR2BucketResponse upsertBucket(CloudflareR2BucketEntity entity, String expectedApiToken) {
        validateAccount(entity.getAccountId(), expectedApiToken);
        r2BucketRepository
                .findByAccountIdAndBucketName(entity.getAccountId(), entity.getBucketName())
                .ifPresent(existing -> entity.setId(existing.getId()));
        return CloudflareR2BucketMapper.toResponse(r2BucketRepository.save(entity));
    }

    @Transactional
    public List<CloudflareR2BucketResponse> reconcileBuckets(
            String accountId,
            String expectedApiToken,
            List<CloudflareR2BucketEntity> buckets,
            boolean removeMissing
    ) {
        validateAccount(accountId, expectedApiToken);
        List<CloudflareR2BucketEntity> existingBuckets = r2BucketRepository.findByAccountId(accountId);
        Map<String, CloudflareR2BucketEntity> existingMap = new HashMap<>();
        existingBuckets.forEach(b -> existingMap.put(b.getBucketName(), b));
        Set<String> incomingNames = new HashSet<>();
        for (CloudflareR2BucketEntity bucket : buckets) {
            if (!accountId.equals(bucket.getAccountId()) || !incomingNames.add(bucket.getBucketName())) {
                throw new IllegalArgumentException("Invalid R2 bucket inventory");
            }
            CloudflareR2BucketEntity existing = existingMap.get(bucket.getBucketName());
            if (existing != null) {
                bucket.setId(existing.getId());
            }
        }
        r2BucketRepository.saveAll(buckets);
        if (removeMissing) {
            List<CloudflareR2BucketEntity> missing =
                    existingBuckets.stream().filter(b -> !incomingNames.contains(b.getBucketName())).toList();
            r2BucketRepository.deleteAll(missing);
        }
        return CloudflareR2BucketMapper.toResponseList(r2BucketRepository.findByAccountId(accountId));
    }

    @Transactional
    public void deleteBucket(String accountId, String bucketName, String expectedApiToken) {
        validateAccount(accountId, expectedApiToken);
        r2BucketRepository.deleteByAccountIdAndBucketName(accountId, bucketName);
    }

    private void validateAccount(String accountId, String expectedApiToken) {
        CloudflareAccountEntity account =
                accountRepository
                        .findByAccountIdForUpdate(accountId)
                        .orElseThrow(() ->
                                new ResponseStatusException(HttpStatus.NOT_FOUND, "Cloudflare account not found"));
        if (!Objects.equals(account.getApiToken(), expectedApiToken)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Account credentials changed. Retry operation.");
        }
    }
}
