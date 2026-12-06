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

    private final HuggingFaceBucketApiClient
            huggingFaceBucketApiClient;

    private final HuggingFaceAccountRepository
            huggingFaceAccountRepository;

    private final HuggingFaceBucketRepository
            huggingFaceBucketRepository;

    private final HuggingFaceBucketPersistenceService
            huggingFaceBucketPersistenceService;

    private final ObjectMapper objectMapper;

    // --------------------------------------------------
    // Synchronize all buckets belonging to an account
    // --------------------------------------------------

    public List<HuggingFaceBucketResponse> syncBuckets(
            String accountId) {

        HuggingFaceAccountEntity account =
                getAccount(accountId);

        log.info(
                "Synchronizing Hugging Face buckets for account: {}",
                accountId
        );

        // Fetch complete source inventory

        List<JsonNode> buckets =
                huggingFaceBucketApiClient.getBucketsRaw(
                        account.getApiKey()
                );

        if (buckets == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid Hugging Face bucket list"
            );
        }

        List<HuggingFaceBucketEntity> entities =
                new ArrayList<>();

        Set<String> visitedBuckets =
                new HashSet<>();

        // Convert each source bucket to an entity

        for (JsonNode bucketDetails : buckets) {

            HuggingFaceBucketEntity entity =
                    toBucketEntity(
                            account,
                            bucketDetails
                    );

            if (!visitedBuckets.add(entity.getBucketId())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Duplicate bucket identifier"
                );
            }

            entities.add(entity);
        }

        // Database changes occur only after successful
        // retrieval and validation of the entire inventory

        return huggingFaceBucketPersistenceService
                .reconcileBuckets(
                        accountId,
                        entities
                );
    }

    // --------------------------------------------------
    // Synchronize an individual bucket from Hugging Face
    // --------------------------------------------------

    public HuggingFaceBucketResponse syncBucket(
            String accountId,
            String owner,
            String bucketName) {

        HuggingFaceAccountEntity account =
                getAccount(accountId);

        validateOwner(account, owner);

        JsonNode bucketDetails =
                huggingFaceBucketApiClient.getBucketDetails(
                        account.getApiKey(),
                        owner,
                        bucketName
                );

        HuggingFaceBucketEntity entity =
                toBucketEntity(
                        account,
                        bucketDetails
                );

        String expectedBucketId =
                owner + "/" + bucketName;

        if (!expectedBucketId.equals(entity.getBucketId())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unexpected bucket identifier from Hugging Face"
            );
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
                huggingFaceBucketRepository.findAll()
        );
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
                        .findByAccountId(accountId)
        );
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
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Bucket not found: " + id
                        ));
    }

    // --------------------------------------------------
    // Get individual bucket from PostgreSQL
    // --------------------------------------------------

    @Transactional(readOnly = true)
    public HuggingFaceBucketResponse getBucket(
            String accountId,
            String owner,
            String bucketName) {

        HuggingFaceBucketEntity entity =
                getBucketEntity(
                        accountId,
                        owner,
                        bucketName
                );

        return HuggingFaceBucketMapper.toResponse(
                entity
        );
    }

    // --------------------------------------------------
    // Get complete stored bucket JSON
    // --------------------------------------------------

    @Transactional(readOnly = true)
    public Map<String, Object> getBucketDetails(
            String accountId,
            String owner,
            String bucketName) {

        HuggingFaceBucketEntity entity =
                getBucketEntity(
                        accountId,
                        owner,
                        bucketName
                );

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

        HuggingFaceAccountEntity account =
                getAccount(accountId);

        validateOwner(account, owner);

        return huggingFaceBucketApiClient.getBucketFiles(
                account.getApiKey(),
                owner,
                bucketName,
                prefix,
                recursive
        );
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
                    "Invalid bucket details"
            );
        }

        HuggingFaceBucketResponseDto bucket =
                objectMapper.treeToValue(
                        bucketDetails,
                        HuggingFaceBucketResponseDto.class
                );

        String[] parts = parseBucketId(
                bucket.bucketId()
        );

        validateOwner(account, parts[0]);

        Map<String, Object> details =
                objectMapper.convertValue(
                        bucketDetails,
                        new TypeReference<
                                Map<String, Object>>() {}
                );

        return HuggingFaceBucketMapper.toEntity(
                account.getAccountId(),
                bucket,
                details
        );
    }

    // --------------------------------------------------
    // Get registered Hugging Face account
    // --------------------------------------------------

    private HuggingFaceAccountEntity getAccount(
            String accountId) {

        return huggingFaceAccountRepository
                .findByAccountId(accountId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Hugging Face account not found: "
                                        + accountId
                        ));
    }

    // --------------------------------------------------
    // Get bucket entity from PostgreSQL
    // --------------------------------------------------

    private HuggingFaceBucketEntity getBucketEntity(
            String accountId,
            String owner,
            String bucketName) {

        String bucketId =
                owner + "/" + bucketName;

        return huggingFaceBucketRepository
                .findByAccountIdAndBucketId(
                        accountId,
                        bucketId
                )
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Bucket not found: " + bucketId
                        ));
    }

    // --------------------------------------------------
    // Validate bucket identifier
    // --------------------------------------------------

    private String[] parseBucketId(String bucketId) {

        if (bucketId == null || bucketId.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Bucket identifier is missing"
            );
        }

        String[] parts = bucketId.split("/", -1);

        if (parts.length != 2
                || parts[0].isBlank()
                || parts[1].isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid bucket identifier: " + bucketId
            );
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
                    "Bucket does not belong to the registered account"
            );
        }
    }
}