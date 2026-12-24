package com.kamalkavin96.backend.huggingface.controller;

import com.kamalkavin96.backend.huggingface.dto.response.space.HuggingFaceSpaceResponse;
import com.kamalkavin96.backend.huggingface.services.HuggingFaceSpaceService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/huggingface/spaces")
public class HuggingFaceSpaceController {
    private final HuggingFaceSpaceService huggingFaceSpaceService;

    @GetMapping
    public ResponseEntity<List<HuggingFaceSpaceResponse>> getAllSpaces() {
        return ResponseEntity.ok(huggingFaceSpaceService.getAllSpaces());
    }

    @GetMapping("/account/{accountId}")
    public ResponseEntity<List<HuggingFaceSpaceResponse>> getSpacesByAccountId(
            @PathVariable
            String accountId
    ) {
        return ResponseEntity.ok(huggingFaceSpaceService.getSpacesByAccountId(accountId));
    }

    @PostMapping("/account/{accountId}/sync")
    public ResponseEntity<List<HuggingFaceSpaceResponse>> syncSpaces(
            @PathVariable
            String accountId
    ) {
        return ResponseEntity.ok(huggingFaceSpaceService.syncSpaces(accountId));
    }

    @GetMapping("/account/{accountId}/{owner}/{spaceName}")
    public ResponseEntity<HuggingFaceSpaceResponse> getSpace(
            @PathVariable
            String accountId,
            @PathVariable
            String owner,
            @PathVariable
            String spaceName
    ) {
        return ResponseEntity.ok(huggingFaceSpaceService.getSpace(accountId, owner, spaceName));
    }

    @PostMapping("/account/{accountId}/{owner}/{spaceName}/sync")
    public ResponseEntity<HuggingFaceSpaceResponse> syncSpace(
            @PathVariable
            String accountId,
            @PathVariable
            String owner,
            @PathVariable
            String spaceName
    ) {
        return ResponseEntity.ok(huggingFaceSpaceService.syncSpace(accountId, owner, spaceName));
    }

    @GetMapping("/account/{accountId}/{owner}/{spaceName}/application-url")
    public ResponseEntity<Map<String, String>> getSpaceApplicationUrl(
            @PathVariable String accountId,
            @PathVariable String owner,
            @PathVariable String spaceName
    ) {
        return ResponseEntity.ok()
                .cacheControl(org.springframework.http.CacheControl.noStore())
                .body(huggingFaceSpaceService.getSpaceApplicationUrl(accountId, owner, spaceName));
    }

    @GetMapping("/account/{accountId}/{owner}/{spaceName}/details")
    public ResponseEntity<Map<String, Object>> getSpaceDetails(
            @PathVariable
            String accountId,
            @PathVariable
            String owner,
            @PathVariable
            String spaceName
    ) {
        return ResponseEntity.ok(huggingFaceSpaceService.getSpaceDetails(accountId, owner, spaceName));
    }

    @GetMapping("/account/{accountId}/{owner}/{spaceName}/runtime")
    public ResponseEntity<Map<String, Object>> getSpaceRuntime(
            @PathVariable
            String accountId,
            @PathVariable
            String owner,
            @PathVariable
            String spaceName
    ) {
        return ResponseEntity.ok(huggingFaceSpaceService.getSpaceRuntime(accountId, owner, spaceName));
    }
}
