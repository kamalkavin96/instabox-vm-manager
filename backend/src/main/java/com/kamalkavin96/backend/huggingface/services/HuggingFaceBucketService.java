package com.kamalkavin96.backend.huggingface.services;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.huggingface.client.HuggingFaceBucketApiClient;
import com.kamalkavin96.backend.huggingface.dto.request.bucket.HuggingFaceCreateBucketRequest;
import com.kamalkavin96.backend.huggingface.dto.request.bucket.HuggingFaceRenameBucketRequest;
import com.kamalkavin96.backend.huggingface.dto.response.bucket.HuggingFaceBucketFileResponseDto;
import com.kamalkavin96.backend.huggingface.dto.response.bucket.HuggingFaceBucketResponse;
import com.kamalkavin96.backend.huggingface.dto.response.bucket.HuggingFaceBucketResponseDto;
import com.kamalkavin96.backend.huggingface.entity.HuggingFaceAccountEntity;
import com.kamalkavin96.backend.huggingface.entity.HuggingFaceBucketEntity;
import com.kamalkavin96.backend.huggingface.mapper.HuggingFaceBucketMapper;
import com.kamalkavin96.backend.huggingface.repository.HuggingFaceAccountRepository;
import com.kamalkavin96.backend.huggingface.repository.HuggingFaceBucketRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
@Slf4j
@RequiredArgsConstructor
public class HuggingFaceBucketService {

        private final HuggingFaceBucketApiClient huggingFaceBucketApiClient;

        private final HuggingFaceAccountRepository huggingFaceAccountRepository;

        private final HuggingFaceBucketRepository huggingFaceBucketRepository;

        private final HuggingFaceBucketPersistenceService huggingFaceBucketPersistenceService;

        private final ObjectMapper objectMapper;

        // --------------------------------------------------
        // Synchronize all buckets belonging to an account
        // --------------------------------------------------

        public List<HuggingFaceBucketResponse> syncBuckets(
                        String accountId) {

                HuggingFaceAccountEntity account = getAccount(accountId);

                log.info(
                                "Synchronizing Hugging Face buckets for account: {}",
                                accountId);

                // Fetch complete source inventory

                List<JsonNode> buckets = huggingFaceBucketApiClient.getBucketsRaw(
                                account.getApiKey());

                if (buckets == null) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_GATEWAY,
                                        "Invalid Hugging Face bucket list");
                }

                List<HuggingFaceBucketEntity> entities = new ArrayList<>();

                Set<String> visitedBuckets = new HashSet<>();

                // Convert each source bucket to an entity

                for (JsonNode bucketDetails : buckets) {

                        HuggingFaceBucketEntity entity = toBucketEntity(
                                        account,
                                        bucketDetails);

                        if (!visitedBuckets.add(entity.getBucketId())) {

                                throw new ResponseStatusException(
                                                HttpStatus.BAD_GATEWAY,
                                                "Duplicate bucket identifier");
                        }

                        entities.add(entity);
                }

                // Database changes occur only after successful
                // retrieval and validation of the entire inventory

                return huggingFaceBucketPersistenceService
                                .reconcileBuckets(
                                                accountId,
                                                entities);
        }

        // --------------------------------------------------
        // Synchronize an individual bucket from Hugging Face
        // --------------------------------------------------

        public HuggingFaceBucketResponse syncBucket(
                        String accountId,
                        String owner,
                        String bucketName) {

                HuggingFaceAccountEntity account = getAccount(accountId);

                validateOwner(account, owner);

                JsonNode bucketDetails = huggingFaceBucketApiClient.getBucketDetails(
                                account.getApiKey(),
                                owner,
                                bucketName);

                HuggingFaceBucketEntity entity = toBucketEntity(
                                account,
                                bucketDetails);

                String expectedBucketId = owner + "/" + bucketName;

                if (!expectedBucketId.equals(entity.getBucketId())) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_GATEWAY,
                                        "Unexpected bucket identifier from Hugging Face");
                }

                return huggingFaceBucketPersistenceService
                                .upsertBucket(entity);
        }

        // --------------------------------------------------
        // Get all buckets from PostgreSQL
        // --------------------------------------------------

        @Transactional(readOnly = true)
        public List<HuggingFaceBucketResponse> getAllBuckets() {

                return HuggingFaceBucketMapper.toResponseList(
                                huggingFaceBucketRepository.findAll());
        }

        // --------------------------------------------------
        // Get buckets by account from PostgreSQL
        // --------------------------------------------------

        @Transactional(readOnly = true)
        public List<HuggingFaceBucketResponse> getBucketsByAccountId(
                        String accountId) {

                getAccount(accountId);

                return HuggingFaceBucketMapper.toResponseList(
                                huggingFaceBucketRepository
                                                .findByAccountId(accountId));
        }

        // --------------------------------------------------
        // Get bucket by local database ID
        // --------------------------------------------------

        @Transactional(readOnly = true)
        public HuggingFaceBucketResponse getBucketById(
                        Long id) {

                return huggingFaceBucketRepository
                                .findById(id)
                                .map(HuggingFaceBucketMapper::toResponse)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Bucket not found: " + id));
        }

        // --------------------------------------------------
        // Get individual bucket from PostgreSQL
        // --------------------------------------------------

        @Transactional(readOnly = true)
        public HuggingFaceBucketResponse getBucket(
                        String accountId,
                        String owner,
                        String bucketName) {

                HuggingFaceBucketEntity entity = getBucketEntity(
                                accountId,
                                owner,
                                bucketName);

                return HuggingFaceBucketMapper.toResponse(
                                entity);
        }

        // --------------------------------------------------
        // Get complete stored bucket JSON
        // --------------------------------------------------

        @Transactional(readOnly = true)
        public Map<String, Object> getBucketDetails(
                        String accountId,
                        String owner,
                        String bucketName) {

                HuggingFaceBucketEntity entity = getBucketEntity(
                                accountId,
                                owner,
                                bucketName);

                return entity.getBucketDetails();
        }

        // --------------------------------------------------
        // Get live bucket files and directories
        // --------------------------------------------------

        public List<HuggingFaceBucketFileResponseDto> getBucketFiles(
                        String accountId,
                        String owner,
                        String bucketName,
                        String prefix,
                        boolean recursive) {

                HuggingFaceAccountEntity account = getAccount(accountId);

                validateOwner(account, owner);

                return huggingFaceBucketApiClient.getBucketFiles(
                                account.getApiKey(),
                                owner,
                                bucketName,
                                prefix,
                                recursive);
        }

        // --------------------------------------------------
        // Convert raw Hugging Face JSON to entity
        // --------------------------------------------------

        private HuggingFaceBucketEntity toBucketEntity(
                        HuggingFaceAccountEntity account,
                        JsonNode bucketDetails) {

                if (bucketDetails == null || !bucketDetails.isObject()) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_GATEWAY,
                                        "Invalid bucket details");
                }

                HuggingFaceBucketResponseDto bucket = objectMapper.treeToValue(
                                bucketDetails,
                                HuggingFaceBucketResponseDto.class);

                String[] parts = parseBucketId(
                                bucket.bucketId());

                validateOwner(account, parts[0]);

                Map<String, Object> details = objectMapper.convertValue(
                                bucketDetails,
                                new TypeReference<Map<String, Object>>() {
                                });

                return HuggingFaceBucketMapper.toEntity(
                                account.getAccountId(),
                                bucket,
                                details);
        }

        // --------------------------------------------------
        // Get registered Hugging Face account
        // --------------------------------------------------

        private HuggingFaceAccountEntity getAccount(
                        String accountId) {

                return huggingFaceAccountRepository
                                .findByAccountId(accountId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Hugging Face account not found: "
                                                                + accountId));
        }

        // --------------------------------------------------
        // Get bucket entity from PostgreSQL
        // --------------------------------------------------

        private HuggingFaceBucketEntity getBucketEntity(
                        String accountId,
                        String owner,
                        String bucketName) {

                String bucketId = owner + "/" + bucketName;

                return huggingFaceBucketRepository
                                .findByAccountIdAndBucketId(
                                                accountId,
                                                bucketId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Bucket not found: " + bucketId));
        }

        // --------------------------------------------------
        // Validate bucket identifier
        // --------------------------------------------------

        private String[] parseBucketId(String bucketId) {

                if (bucketId == null || bucketId.isBlank()) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_GATEWAY,
                                        "Bucket identifier is missing");
                }

                String[] parts = bucketId.split("/", -1);

                if (parts.length != 2
                                || parts[0].isBlank()
                                || parts[1].isBlank()) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_GATEWAY,
                                        "Invalid bucket identifier: " + bucketId);
                }

                return parts;
        }

        // --------------------------------------------------
        // Validate personal account namespace
        // --------------------------------------------------

        private void validateOwner(
                        HuggingFaceAccountEntity account,
                        String owner) {

                if (account.getName() == null
                                || !account.getName().equalsIgnoreCase(owner)) {

                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "Bucket does not belong to the registered account");
                }
        }

        // --------------------------------------------------
        // Create a bucket in Hugging Face and synchronize
        // the created bucket into PostgreSQL
        // --------------------------------------------------

        // --------------------------------------------------
        // Create a bucket with CDN pre-warming configuration
        // --------------------------------------------------

        public HuggingFaceBucketResponse createBucket(
                        String accountId,
                        HuggingFaceCreateBucketRequest request) {

                HuggingFaceAccountEntity account = getAccount(accountId);

                String owner = account.getName();

                String bucketName = request.bucketName();

                if (owner == null || owner.isBlank()) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Hugging Face account namespace is missing");
                }

                log.info(
                                "Creating Hugging Face bucket. "
                                                + "Account: {}, Bucket: {}/{}, CDN regions: {}",
                                accountId,
                                owner,
                                bucketName,
                                request.cdn());

                // Create remote bucket with CDN configuration

                huggingFaceBucketApiClient.createBucket(
                                account.getApiKey(),
                                owner,
                                bucketName,
                                request.privateBucket(),
                                request.region(),
                                request.cdn());

                log.info(
                                "Hugging Face bucket created remotely: {}/{}",
                                owner,
                                bucketName);

                // Synchronize complete bucket metadata

                HuggingFaceBucketResponse response = syncBucket(
                                accountId,
                                owner,
                                bucketName);

                log.info(
                                "Hugging Face bucket created and synchronized: {}/{}",
                                owner,
                                bucketName);

                return response;
        }

        // --------------------------------------------------
        // Delete a bucket from Hugging Face and PostgreSQL
        // --------------------------------------------------

        public void deleteBucket(
                        String accountId,
                        String owner,
                        String bucketName) {

                HuggingFaceAccountEntity account = getAccount(accountId);

                validateOwner(account, owner);

                String bucketId = owner + "/" + bucketName;

                log.info(
                                "Deleting Hugging Face bucket. Account: {}, Bucket: {}",
                                accountId,
                                bucketId);

                // Delete bucket from Hugging Face first

                huggingFaceBucketApiClient.deleteBucket(
                                account.getApiKey(),
                                owner,
                                bucketName,
                                true);

                // Delete the corresponding local database record

                long deletedCount = huggingFaceBucketPersistenceService
                                .deleteLocalBucket(
                                                accountId,
                                                bucketId);

                log.info(
                                "Hugging Face bucket deletion completed. "
                                                + "Account: {}, Bucket: {}, Local records deleted: {}",
                                accountId,
                                bucketId,
                                deletedCount);
        }

        // --------------------------------------------------
        // Rename bucket and synchronize local metadata
        // --------------------------------------------------

        public HuggingFaceBucketResponse renameBucket(
                        String accountId,
                        String owner,
                        String bucketName,
                        HuggingFaceRenameBucketRequest request) {

                HuggingFaceAccountEntity account = getAccount(accountId);

                validateOwner(account, owner);

                String newBucketName = request.newBucketName();

                // Validate bucket name change

                if (bucketName.equalsIgnoreCase(newBucketName)) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "New bucket name must be different from the current name");
                }

                String oldBucketId = owner + "/" + bucketName;

                String newBucketId = owner + "/" + newBucketName;

                log.info(
                                "Renaming Hugging Face bucket. Account: {}, From: {}, To: {}",
                                accountId,
                                oldBucketId,
                                newBucketId);

                // Rename remote bucket

                huggingFaceBucketApiClient.renameBucket(
                                account.getApiKey(),
                                owner,
                                bucketName,
                                newBucketName);

                log.info(
                                "Remote Hugging Face bucket renamed: {} -> {}",
                                oldBucketId,
                                newBucketId);

                try {

                        // Retrieve renamed bucket metadata

                        JsonNode response = huggingFaceBucketApiClient.getBucketDetails(
                                        account.getApiKey(),
                                        owner,
                                        newBucketName);

                        // Convert remote metadata to entity

                        HuggingFaceBucketEntity renamedBucket = toBucketEntity(account, response);

                        // Validate returned bucket identifier

                        if (!newBucketId.equals(renamedBucket.getBucketId())) {

                                throw new ResponseStatusException(
                                                HttpStatus.BAD_GATEWAY,
                                                "Unexpected renamed bucket identifier");
                        }

                        // Synchronize local database atomically

                        HuggingFaceBucketResponse savedBucket = huggingFaceBucketPersistenceService
                                        .reconcileRenamedBucket(
                                                        accountId,
                                                        oldBucketId,
                                                        renamedBucket);

                        log.info(
                                        "Renamed bucket synchronized successfully: {}",
                                        newBucketId);

                        return savedBucket;

                } catch (RuntimeException exception) {

                        log.error(
                                        "Remote bucket renamed but local synchronization failed. "
                                                        + "Account: {}, Old bucket: {}, New bucket: {}",
                                        accountId,
                                        oldBucketId,
                                        newBucketId,
                                        exception);

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_GATEWAY,
                                        "Bucket was renamed remotely, but local synchronization "
                                                        + "failed. Please synchronize the account.",
                                        exception);
                }
        }
}