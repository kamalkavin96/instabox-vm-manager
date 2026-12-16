package com.kamalkavin96.backend.huggingface.services;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.huggingface.dto.response.bucket.HuggingFaceBucketResponse;
import com.kamalkavin96.backend.huggingface.entity.HuggingFaceBucketEntity;
import com.kamalkavin96.backend.huggingface.mapper.HuggingFaceBucketMapper;
import com.kamalkavin96.backend.huggingface.repository.HuggingFaceAccountRepository;
import com.kamalkavin96.backend.huggingface.repository.HuggingFaceBucketRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
@RequiredArgsConstructor
public class HuggingFaceBucketPersistenceService {

        private final HuggingFaceBucketRepository huggingFaceBucketRepository;

        private final HuggingFaceAccountRepository huggingFaceAccountRepository;

        // --------------------------------------------------
        // Synchronize all buckets for an account
        // --------------------------------------------------

        @Transactional
        public List<HuggingFaceBucketResponse> reconcileBuckets(
                        String accountId,
                        List<HuggingFaceBucketEntity> sourceBuckets) {

                validateAccount(accountId);

                if (sourceBuckets == null) {

                        throw new IllegalArgumentException(
                                        "Source bucket list must not be null");
                }

                // Validate source data before database changes

                for (HuggingFaceBucketEntity bucket : sourceBuckets) {

                        if (!accountId.equals(bucket.getAccountId())
                                        || bucket.getBucketId() == null
                                        || bucket.getBucketId().isBlank()) {

                                throw new IllegalArgumentException(
                                                "Invalid source bucket");
                        }
                }

                // Fetch existing buckets

                List<HuggingFaceBucketEntity> existingBuckets = huggingFaceBucketRepository
                                .findByAccountId(accountId);

                // Convert existing records to a lookup map

                Map<String, HuggingFaceBucketEntity> existingBucketMap = existingBuckets.stream()
                                .collect(Collectors.toMap(
                                                HuggingFaceBucketEntity::getBucketId,
                                                Function.identity()));

                // Collect source bucket identifiers

                Set<String> sourceBucketIds = sourceBuckets.stream()
                                .map(HuggingFaceBucketEntity::getBucketId)
                                .collect(Collectors.toSet());

                if (sourceBucketIds.size() != sourceBuckets.size()) {

                        throw new IllegalArgumentException(
                                        "Duplicate bucket identifiers in source response");
                }

                List<HuggingFaceBucketEntity> bucketsToSave = new ArrayList<>();

                int insertedCount = 0;

                int updatedCount = 0;

                // Insert or update buckets

                for (HuggingFaceBucketEntity source : sourceBuckets) {

                        HuggingFaceBucketEntity existing = existingBucketMap.get(source.getBucketId());

                        if (existing != null) {

                                source.setId(existing.getId());

                                updatedCount++;

                        } else {

                                insertedCount++;
                        }

                        bucketsToSave.add(source);
                }

                // Find buckets that no longer exist at the source

                List<HuggingFaceBucketEntity> deletedBuckets = existingBuckets.stream()
                                .filter(bucket -> !sourceBucketIds.contains(
                                                bucket.getBucketId()))
                                .toList();

                // Save new and updated records

                List<HuggingFaceBucketEntity> savedBuckets = huggingFaceBucketRepository.saveAll(
                                bucketsToSave);

                // Delete stale local records

                if (!deletedBuckets.isEmpty()) {

                        huggingFaceBucketRepository.deleteAll(
                                        deletedBuckets);
                }

                log.info(
                                "Hugging Face bucket sync completed. "
                                                + "Account: {}, Inserted: {}, "
                                                + "Updated: {}, Deleted: {}",
                                accountId,
                                insertedCount,
                                updatedCount,
                                deletedBuckets.size());

                return HuggingFaceBucketMapper.toResponseList(
                                savedBuckets);
        }

        // --------------------------------------------------
        // Insert or update an individual bucket
        // --------------------------------------------------

        @Transactional
        public HuggingFaceBucketResponse upsertBucket(
                        HuggingFaceBucketEntity entity) {

                validateAccount(entity.getAccountId());

                huggingFaceBucketRepository
                                .findByAccountIdAndBucketId(
                                                entity.getAccountId(),
                                                entity.getBucketId())
                                .ifPresent(existing -> entity.setId(existing.getId()));

                HuggingFaceBucketEntity savedEntity = huggingFaceBucketRepository.save(entity);

                log.info(
                                "Hugging Face bucket synchronized: {}",
                                entity.getBucketId());

                return HuggingFaceBucketMapper.toResponse(
                                savedEntity);
        }

        // --------------------------------------------------
        // Delete a local bucket record
        // --------------------------------------------------

        @Transactional
        public long deleteLocalBucket(
                        String accountId,
                        String bucketId) {

                return huggingFaceBucketRepository
                                .deleteByAccountIdAndBucketId(
                                                accountId,
                                                bucketId);
        }

        // --------------------------------------------------
        // Validate account
        // --------------------------------------------------

        private void validateAccount(String accountId) {

                if (!huggingFaceAccountRepository
                                .existsByAccountId(accountId)) {

                        throw new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Hugging Face account not found: " + accountId);
                }
        }

        // --------------------------------------------------
        // Reconcile renamed bucket in local database
        // --------------------------------------------------

        @Transactional
        public HuggingFaceBucketResponse reconcileRenamedBucket(
                        String accountId,
                        String oldBucketId,
                        HuggingFaceBucketEntity renamedBucket) {

                HuggingFaceBucketResponse savedBucket = upsertBucket(renamedBucket);
                deleteLocalBucket(accountId, oldBucketId);
                return savedBucket;
        }
}