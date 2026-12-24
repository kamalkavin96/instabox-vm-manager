package com.kamalkavin96.backend.huggingface.services;

import com.kamalkavin96.backend.huggingface.client.HuggingFaceAccountApiClient;
import com.kamalkavin96.backend.huggingface.dto.response.account.HuggingFaceAccountResponse;
import com.kamalkavin96.backend.huggingface.dto.response.account.HuggingFaceAccountResponseDto;
import com.kamalkavin96.backend.huggingface.entity.HuggingFaceAccountEntity;
import com.kamalkavin96.backend.huggingface.mapper.HuggingFaceAccountMapper;
import com.kamalkavin96.backend.huggingface.repository.HuggingFaceAccountRepository;
import com.kamalkavin96.backend.huggingface.repository.HuggingFaceBucketRepository;
import com.kamalkavin96.backend.huggingface.repository.HuggingFaceSpaceRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Slf4j
@RequiredArgsConstructor
public class HuggingFaceAccountService {
    private final HuggingFaceAccountApiClient huggingFaceAccountApiClient;
    private final HuggingFaceAccountRepository huggingFaceAccountRepository;
    private final HuggingFaceSpaceRepository huggingFaceSpaceRepository;
    private final HuggingFaceBucketRepository huggingFaceBucketRepository;
    private final com.kamalkavin96.backend.huggingface.s3.HuggingFaceS3CredentialsRepository s3CredentialsRepository;

    @Transactional
    public HuggingFaceAccountResponse addAccount(String apiKey) {
        HuggingFaceAccountResponseDto account = huggingFaceAccountApiClient.getCurrentUser(apiKey);
        if (account == null || account.id() == null || account.id().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Invalid account response from Hugging Face");
        }
        HuggingFaceAccountEntity entity = HuggingFaceAccountMapper.toEntity(account);
        entity.setApiKey(apiKey);
        huggingFaceAccountRepository
                .findByAccountId(entity.getAccountId())
                .ifPresent(existing -> entity.setId(existing.getId()));
        HuggingFaceAccountEntity savedEntity = huggingFaceAccountRepository.save(entity);
        log.info("Hugging Face account saved: {}", savedEntity.getAccountId());
        return HuggingFaceAccountMapper.toResponse(savedEntity);
    }

    /**
     * Refresh the registered account's profile and token metadata using the same
     * stored credential. The returned identity must match the selected account.
     */
    @Transactional
    public HuggingFaceAccountResponse syncAccount(String accountId) {
        HuggingFaceAccountEntity existing = huggingFaceAccountRepository
                .findByAccountId(accountId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Hugging Face account not found"));
        HuggingFaceAccountResponseDto remote = huggingFaceAccountApiClient.getCurrentUser(existing.getApiKey());
        if (remote == null || remote.id() == null || !accountId.equals(remote.id())) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Hugging Face account identity did not match the registered account");
        }
        HuggingFaceAccountEntity refreshed = HuggingFaceAccountMapper.toEntity(remote);
        refreshed.setId(existing.getId());
        refreshed.setApiKey(existing.getApiKey());
        return HuggingFaceAccountMapper.toResponse(huggingFaceAccountRepository.save(refreshed));
    }

    @Transactional(readOnly = true)
    public List<HuggingFaceAccountResponse> getAllAccounts() {
        return HuggingFaceAccountMapper.toResponseList(huggingFaceAccountRepository.findAll());
    }

    @Transactional(readOnly = true)
    public HuggingFaceAccountResponse getAccountByAccountId(String accountId) {
        return huggingFaceAccountRepository
                .findByAccountId(accountId)
                .map(HuggingFaceAccountMapper::toResponse)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND, "Hugging Face account not found: " + accountId));
    }

    @Transactional
    public void deleteAccountByAccountId(String accountId) {
        if (!huggingFaceAccountRepository.existsByAccountId(accountId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Hugging Face account not found: " + accountId);
        }
        long deletedSpaces = huggingFaceSpaceRepository.deleteByAccountId(accountId);
        long deletedBuckets = huggingFaceBucketRepository.deleteByAccountId(accountId);
        s3CredentialsRepository.deleteById(accountId);
        long deletedAccounts = huggingFaceAccountRepository.deleteByAccountId(accountId);
        if (deletedAccounts == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Hugging Face account not found: " + accountId);
        }
        log.info(
                "Hugging Face account deleted. AccountId: {}, Spaces: {}, Buckets: {}",
                accountId,
                deletedSpaces,
                deletedBuckets);
    }
}
