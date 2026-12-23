package com.kamalkavin96.backend.cloudflare.controller;

import com.kamalkavin96.backend.cloudflare.dto.request.r2.CloudflareR2BucketCreateRequest;
import com.kamalkavin96.backend.cloudflare.dto.response.r2.CloudflareR2BucketResponse;
import com.kamalkavin96.backend.cloudflare.services.CloudflareR2Service;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/cloudflare/r2")
public class CloudflareR2Controller {
    private static final String ACCOUNT_PATH = "/account/{accountId}";
    private static final String BUCKET_PATH = ACCOUNT_PATH + "/{bucketName}";
    private final CloudflareR2Service r2Service;

    @GetMapping
    public List<CloudflareR2BucketResponse> getAllBuckets() {
        return r2Service.getAllBuckets();
    }

    @GetMapping("/id/{id}")
    public CloudflareR2BucketResponse getBucketById(
            @PathVariable
            Long id
    ) {
        return r2Service.getBucketById(id);
    }

    @GetMapping(ACCOUNT_PATH)
    public List<CloudflareR2BucketResponse> getBucketsByAccount(
            @PathVariable
            String accountId
    ) {
        return r2Service.getBucketsByAccount(accountId);
    }

    @GetMapping(BUCKET_PATH)
    public CloudflareR2BucketResponse getBucket(
            @PathVariable
            String accountId,
            @PathVariable
            String bucketName
    ) {
        return r2Service.getBucket(accountId, bucketName);
    }

    @PostMapping(ACCOUNT_PATH)
    @ResponseStatus(HttpStatus.CREATED)
    public CloudflareR2BucketResponse createBucket(
            @PathVariable
            String accountId,
            @Valid
            @RequestBody
            CloudflareR2BucketCreateRequest request
    ) {
        return r2Service.createBucket(accountId, request);
    }

    @DeleteMapping(BUCKET_PATH)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteBucket(
            @PathVariable
            String accountId,
            @PathVariable
            String bucketName
    ) {
        r2Service.deleteBucket(accountId, bucketName);
    }

    @PostMapping(ACCOUNT_PATH + "/sync")
    public List<CloudflareR2BucketResponse> syncBuckets(
            @PathVariable
            String accountId,
            @RequestParam(defaultValue = "false")
            boolean removeMissing
    ) {
        return r2Service.syncBuckets(accountId, removeMissing);
    }

    @PostMapping(BUCKET_PATH + "/sync")
    public CloudflareR2BucketResponse syncBucket(
            @PathVariable
            String accountId,
            @PathVariable
            String bucketName
    ) {
        return r2Service.syncBucket(accountId, bucketName);
    }
}
