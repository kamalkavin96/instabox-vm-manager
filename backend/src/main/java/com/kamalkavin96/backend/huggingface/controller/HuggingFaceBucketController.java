package com.kamalkavin96.backend.huggingface.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.kamalkavin96.backend.huggingface.dto.response.bucket.HuggingFaceBucketFileResponseDto;
import com.kamalkavin96.backend.huggingface.dto.response.bucket.HuggingFaceBucketResponse;
import com.kamalkavin96.backend.huggingface.services.HuggingFaceBucketService;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/huggingface/buckets")
public class HuggingFaceBucketController {

    private final HuggingFaceBucketService
            huggingFaceBucketService;

    // --------------------------------------------------
    // Get all buckets
    // --------------------------------------------------

    @GetMapping
    public ResponseEntity<List<HuggingFaceBucketResponse>>
            getAllBuckets() {

        return ResponseEntity.ok(
                huggingFaceBucketService.getAllBuckets()
        );
    }

    // --------------------------------------------------
    // Get bucket by database ID
    // --------------------------------------------------

    @GetMapping("/{id}")
    public ResponseEntity<HuggingFaceBucketResponse>
            getBucketById(
                    @PathVariable Long id) {

        return ResponseEntity.ok(
                huggingFaceBucketService.getBucketById(id)
        );
    }

    // --------------------------------------------------
    // Get buckets belonging to an account
    // --------------------------------------------------

    @GetMapping("/account/{accountId}")
    public ResponseEntity<List<HuggingFaceBucketResponse>>
            getBucketsByAccountId(
                    @PathVariable String accountId) {

        return ResponseEntity.ok(
                huggingFaceBucketService
                        .getBucketsByAccountId(accountId)
        );
    }

    // --------------------------------------------------
    // Synchronize all account buckets
    // --------------------------------------------------

    @PostMapping("/account/{accountId}/sync")
    public ResponseEntity<List<HuggingFaceBucketResponse>>
            syncBuckets(
                    @PathVariable String accountId) {

        return ResponseEntity.ok(
                huggingFaceBucketService.syncBuckets(accountId)
        );
    }

    // --------------------------------------------------
    // Get individual bucket
    // --------------------------------------------------

    @GetMapping("/account/{accountId}/{owner}/{bucketName}")
    public ResponseEntity<HuggingFaceBucketResponse>
            getBucket(
                    @PathVariable String accountId,
                    @PathVariable String owner,
                    @PathVariable String bucketName) {

        return ResponseEntity.ok(
                huggingFaceBucketService.getBucket(
                        accountId,
                        owner,
                        bucketName
                )
        );
    }

    // --------------------------------------------------
    // Synchronize individual bucket
    // --------------------------------------------------

    @PostMapping("/account/{accountId}/{owner}/{bucketName}/sync")
    public ResponseEntity<HuggingFaceBucketResponse>
            syncBucket(
                    @PathVariable String accountId,
                    @PathVariable String owner,
                    @PathVariable String bucketName) {

        return ResponseEntity.ok(
                huggingFaceBucketService.syncBucket(
                        accountId,
                        owner,
                        bucketName
                )
        );
    }

    // --------------------------------------------------
    // Get complete stored bucket metadata
    // --------------------------------------------------

    @GetMapping("/account/{accountId}/{owner}/{bucketName}/details")
    public ResponseEntity<Map<String, Object>>
            getBucketDetails(
                    @PathVariable String accountId,
                    @PathVariable String owner,
                    @PathVariable String bucketName) {

        return ResponseEntity.ok(
                huggingFaceBucketService.getBucketDetails(
                        accountId,
                        owner,
                        bucketName
                )
        );
    }

    // --------------------------------------------------
    // Get live files and directories
    // --------------------------------------------------

    @GetMapping("/account/{accountId}/{owner}/{bucketName}/files")
    public ResponseEntity<List<HuggingFaceBucketFileResponseDto>>
            getBucketFiles(
                    @PathVariable String accountId,
                    @PathVariable String owner,
                    @PathVariable String bucketName,
                    @RequestParam(required = false)
                    String prefix,
                    @RequestParam(defaultValue = "false")
                    boolean recursive) {

        return ResponseEntity.ok(
                huggingFaceBucketService.getBucketFiles(
                        accountId,
                        owner,
                        bucketName,
                        prefix,
                        recursive
                )
        );
    }
}