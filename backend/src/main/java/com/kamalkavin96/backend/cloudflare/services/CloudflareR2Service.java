package com.kamalkavin96.backend.cloudflare.services;

import com.kamalkavin96.backend.cloudflare.client.CloudflareR2ApiClient;
import com.kamalkavin96.backend.cloudflare.dto.request.r2.CloudflareR2BucketCreateRequest;
import com.kamalkavin96.backend.cloudflare.dto.response.r2.CloudflareR2BucketResponse;
import com.kamalkavin96.backend.cloudflare.dto.response.r2.CloudflareR2BucketResponseDto;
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

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class CloudflareR2Service {
    private final CloudflareR2ApiClient r2ApiClient;
    private final CloudflareR2BucketRepository r2BucketRepository;
    private final CloudflareAccountRepository accountRepository;
    private final CloudflareR2PersistenceService persistenceService;
    private final ObjectMapper objectMapper;

    public CloudflareR2BucketResponse createBucket(String accountId, CloudflareR2BucketCreateRequest request) {
        String token = getApiToken(accountId);
        JsonNode result = r2ApiClient.createBucket(accountId, token, request);
        CloudflareR2BucketResponseDto dto = objectMapper.convertValue(result, CloudflareR2BucketResponseDto.class);
        if (dto.name() == null || dto.name().isBlank()) {
            dto = new CloudflareR2BucketResponseDto(request.bucketName(), java.time.OffsetDateTime.now(), request.location(), request.jurisdiction());
        }
        Map<String, Object> details = objectMapper.convertValue(result, new TypeReference<>() {});
        return persistenceService.upsertBucket(CloudflareR2BucketMapper.toEntity(accountId, dto, details), token);
    }

    public void deleteBucket(String accountId, String bucketName) {
        String token = getApiToken(accountId);
        r2ApiClient.deleteBucket(accountId, bucketName, token);
        persistenceService.deleteBucket(accountId, bucketName, token);
    }

    @Transactional(readOnly = true)
    public List<CloudflareR2BucketResponse> getAllBuckets() {
        return CloudflareR2BucketMapper.toResponseList(r2BucketRepository.findAll());
    }

    @Transactional(readOnly = true)
    public List<CloudflareR2BucketResponse> getBucketsByAccount(String accountId) {
        return CloudflareR2BucketMapper.toResponseList(r2BucketRepository.findByAccountId(accountId));
    }

    @Transactional(readOnly = true)
    public CloudflareR2BucketResponse getBucketById(Long id) {
        return r2BucketRepository
                .findById(id)
                .map(CloudflareR2BucketMapper::toResponse)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "R2 bucket not found"));
    }

    @Transactional(readOnly = true)
    public CloudflareR2BucketResponse getBucket(String accountId, String bucketName) {
        return CloudflareR2BucketMapper.toResponse(getBucketEntity(accountId, bucketName));
    }

    public List<CloudflareR2BucketResponse> syncBuckets(String accountId, boolean removeMissing) {
        String token = getApiToken(accountId);
        List<JsonNode> nodes = r2ApiClient.getBuckets(accountId, token);
        List<CloudflareR2BucketEntity> entities = nodes.stream().map(node -> {
            CloudflareR2BucketResponseDto dto = objectMapper.convertValue(node, CloudflareR2BucketResponseDto.class);
            Map<String, Object> details = objectMapper.convertValue(node, new TypeReference<>() {});
            return CloudflareR2BucketMapper.toEntity(accountId, dto, details);
        }).toList();
        return persistenceService.reconcileBuckets(accountId, token, entities, removeMissing);
    }

    public CloudflareR2BucketResponse syncBucket(String accountId, String bucketName) {
        String token = getApiToken(accountId);
        JsonNode node = r2ApiClient.getBucket(accountId, bucketName, token);
        CloudflareR2BucketResponseDto dto = objectMapper.convertValue(node, CloudflareR2BucketResponseDto.class);
        Map<String, Object> details = objectMapper.convertValue(node, new TypeReference<>() {});
        return persistenceService.upsertBucket(CloudflareR2BucketMapper.toEntity(accountId, dto, details), token);
    }

    private CloudflareR2BucketEntity getBucketEntity(String accountId, String bucketName) {
        return r2BucketRepository
                .findByAccountIdAndBucketName(accountId, bucketName)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "R2 bucket not found"));
    }

    private String getApiToken(String accountId) {
        CloudflareAccountEntity account =
                accountRepository
                        .findByAccountId(accountId)
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Cloudflare account not found"));
        if (account.getApiToken() == null || account.getApiToken().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cloudflare account has no API token configured");
        }
        return account.getApiToken();
    }
}
