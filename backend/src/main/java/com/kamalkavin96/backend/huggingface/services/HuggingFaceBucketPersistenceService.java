package com.kamalkavin96.backend.huggingface.services;

import com.kamalkavin96.backend.huggingface.dto.response.bucket.HuggingFaceBucketResponse;
import com.kamalkavin96.backend.huggingface.entity.HuggingFaceBucketEntity;
import com.kamalkavin96.backend.huggingface.mapper.HuggingFaceBucketMapper;
import com.kamalkavin96.backend.huggingface.repository.HuggingFaceAccountRepository;
import com.kamalkavin96.backend.huggingface.repository.HuggingFaceBucketRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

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
            List<HuggingFaceBucketEntity> sourceBuckets
    ) {
        validateAccount(accountId);
        if (sourceBuckets == null) {
            throw new IllegalArgumentException("Source bucket list must not be null");
        }
        // Validate source data before database changes
        for (HuggingFaceBucketEntity bucket : sourceBuckets) {
            if (!accountId.equals(bucket.getAccountId())
                    || bucket.getBucketId() == null
                    || bucket.getBucketId().isBlank()) {
                throw new IllegalArgumentException("Invalid source bucket");
            }
        }
        // Fetch existing buckets
        List<HuggingFaceBucketEntity> existingBuckets = huggingFaceBucketRepository.findByAccountId(accountId);
        // Convert existing records to a lookup map
        Map<String, HuggingFaceBucketEntity> existingBucketMap =
                existingBuckets.stream()
                        .collect(Collectors.toMap(HuggingFaceBucketEntity::getBucketId, Function.identity()));
        // Collect source bucket identifiers
        Set<String> sourceBucketIds =
                sourceBuckets.stream().map(HuggingFaceBucketEntity::getBucketId).collect(Collectors.toSet());
        if (sourceBucketIds.size() != sourceBuckets.size()) {
            throw new IllegalArgumentException("Duplicate bucket identifiers in source response");
        }
        List<HuggingFaceBucketEntity> bucketsToSave = new ArrayList<>();
        int insertedCount = 0;
        int updatedCount = 0;
        // Insert or update buckets
        for (HuggingFaceBucketEntity source : sourceBuckets) {
            HuggingFaceBucketEntity existing = existingBucketMap.get(source.getBucketId());
            if (existing == null && source.getInternalId() != null && !source.getInternalId().isBlank()) {
                var matches = existingBuckets.stream()
                        .filter(row -> source.getInternalId().equals(row.getInternalId())
                                && !sourceBucketIds.contains(row.getBucketId())).toList();
                if (matches.size() == 1) existing = matches.getFirst();
            }
            if (existing != null) {
                preserveManagerInfo(source, existing);
                updatedCount++;
            } else {
                insertedCount++;
            }
            bucketsToSave.add(source);
        }
        // Preserve the existing local row through a rename when upstream's stable ID matches.
        Set<Long> retainedIds = bucketsToSave.stream().map(HuggingFaceBucketEntity::getId)
                .filter(java.util.Objects::nonNull).collect(Collectors.toSet());
        long matchedRows = bucketsToSave.stream().filter(row -> row.getId() != null).count();
        if (retainedIds.size() != matchedRows)
            throw new IllegalArgumentException("Multiple remote buckets matched one local record");
        List<HuggingFaceBucketEntity> deletedBuckets =
                existingBuckets.stream().filter(bucket -> !sourceBucketIds.contains(bucket.getBucketId())
                        && !retainedIds.contains(bucket.getId())).toList();
        // Save new and updated records
        List<HuggingFaceBucketEntity> savedBuckets = huggingFaceBucketRepository.saveAll(bucketsToSave);
        // Delete stale local records
        if (!deletedBuckets.isEmpty()) {
            huggingFaceBucketRepository.deleteAll(deletedBuckets);
        }
        log.info(
                "Hugging Face bucket sync completed. " + "Account: {}, Inserted: {}, " + "Updated: {}, Deleted: {}",
                accountId,
                insertedCount,
                updatedCount,
                deletedBuckets.size());
        return HuggingFaceBucketMapper.toResponseList(savedBuckets);
    }

    // --------------------------------------------------
    // Insert or update an individual bucket
    // --------------------------------------------------
    @Transactional
    public HuggingFaceBucketResponse upsertBucket(HuggingFaceBucketEntity entity) {
        validateAccount(entity.getAccountId());
        var existing = huggingFaceBucketRepository.findByAccountIdAndBucketId(entity.getAccountId(), entity.getBucketId());
        if (existing.isEmpty() && entity.getInternalId() != null && !entity.getInternalId().isBlank()) {
            var matches = huggingFaceBucketRepository.findByAccountIdAndInternalId(entity.getAccountId(), entity.getInternalId());
            if (matches.size() == 1) existing = java.util.Optional.of(matches.getFirst());
        }
        existing.ifPresent(row -> preserveManagerInfo(entity, row));
        HuggingFaceBucketEntity savedEntity = huggingFaceBucketRepository.save(entity);
        log.info("Hugging Face bucket synchronized: {}", entity.getBucketId());
        return HuggingFaceBucketMapper.toResponse(savedEntity);
    }

    // --------------------------------------------------
    // Delete a local bucket record
    // --------------------------------------------------
    @Transactional
    public long deleteLocalBucket(String accountId, String bucketId) {
        return huggingFaceBucketRepository.deleteByAccountIdAndBucketId(accountId, bucketId);
    }

    // --------------------------------------------------
    // Validate account
    // --------------------------------------------------
    private void validateAccount(String accountId) {
        if (!huggingFaceAccountRepository.existsByAccountId(accountId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Hugging Face account not found: " + accountId);
        }
    }

    // --------------------------------------------------
    // Reconcile renamed bucket in local database
    // --------------------------------------------------
    @Transactional
    public HuggingFaceBucketResponse reconcileRenamedBucket(
            String accountId,
            String oldBucketId,
            HuggingFaceBucketEntity renamedBucket
    ) {
        validateAccount(accountId);
        var old = huggingFaceBucketRepository.findByAccountIdAndBucketId(accountId, oldBucketId);
        var next = huggingFaceBucketRepository.findByAccountIdAndBucketId(accountId, renamedBucket.getBucketId());
        if (old.isPresent() && next.isEmpty()) {
            // Reuse the row rather than delete/reinsert; keeps local metadata even without a remote internal ID.
            preserveManagerInfo(renamedBucket, old.get());
            return HuggingFaceBucketMapper.toResponse(huggingFaceBucketRepository.save(renamedBucket));
        }
        HuggingFaceBucketResponse savedBucket = upsertBucket(renamedBucket);
        if (old.isPresent() && !oldBucketId.equals(renamedBucket.getBucketId())) {
            if (savedBucket.managerAlias() == null && savedBucket.managerDescription() == null) {
                huggingFaceBucketRepository.updateManagerInfo(accountId, renamedBucket.getBucketId(),
                        old.get().getManagerAlias(), old.get().getManagerDescription());
                savedBucket = HuggingFaceBucketMapper.toResponse(huggingFaceBucketRepository
                        .findByAccountIdAndBucketId(accountId, renamedBucket.getBucketId()).orElseThrow());
            }
            deleteLocalBucket(accountId, oldBucketId);
        }
        return savedBucket;
    }

    private static void preserveManagerInfo(HuggingFaceBucketEntity target, HuggingFaceBucketEntity existing) {
        target.setId(existing.getId());
        target.setManagerAlias(existing.getManagerAlias());
        target.setManagerDescription(existing.getManagerDescription());
    }
}
