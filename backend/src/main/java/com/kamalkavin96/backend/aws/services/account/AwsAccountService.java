package com.kamalkavin96.backend.aws.services.account;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.aws.client.account.AwsAccountApiClient;
import com.kamalkavin96.backend.aws.dto.request.account.AwsAccountRequest;
import com.kamalkavin96.backend.aws.dto.response.account.*;
import com.kamalkavin96.backend.aws.entity.account.AwsAccountEntity;
import com.kamalkavin96.backend.aws.enums.AwsAuthenticationType;
import com.kamalkavin96.backend.aws.mapper.account.AwsAccountMapper;
import com.kamalkavin96.backend.aws.repository.account.AwsAccountRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import software.amazon.awssdk.awscore.exception.AwsServiceException;

@Slf4j
@Service
@RequiredArgsConstructor
public class AwsAccountService {

    private final AwsAccountRepository repository;

    private final AwsAccountApiClient apiClient;

    private final AwsAccountMapper mapper;

    private final AwsAccountPersistenceService persistenceService;

    private static final Set<String> INVALID_CREDENTIAL_ERRORS =
        Set.of(
            "ExpiredToken",
            "ExpiredTokenException",
            "InvalidClientTokenId",
            "UnrecognizedClientException",
            "InvalidAccessKeyId",
            "SignatureDoesNotMatch"
        );

    public AwsAccountResponse register(
            AwsAccountRequest request) {

        var identity = apiClient.verify(request);

        return mapper.toResponse(
            persistenceService.register(request, identity)
        );
    }

    public AwsIdentityResponse verify(
            AwsAccountRequest request) {

        return apiClient.verify(request);
    }

    public List<AwsAccountResponse> getAccounts() {

        return repository.findAllByOrderByAccountNameAsc()
            .stream()
            .map(mapper::toResponse)
            .toList();
    }

    public AwsAccountResponse getAccount(Long id) {

        return mapper.toResponse(findAccount(id));
    }

    public AwsAccountResponse getByAccountNumber(
            String accountNumber) {

        return repository.findByAccountNumber(accountNumber)
            .map(mapper::toResponse)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "AWS account not found"
            ));
    }

    public AwsAccountResponse update(
            Long id,
            AwsAccountRequest request) {

        var account = findAccount(id);

        var identity = apiClient.verify(request);

        return mapper.toResponse(
            persistenceService.update(
                id,
                account.getVersion(),
                request,
                identity
            )
        );
    }

    public AwsAccountResponse synchronize(Long id) {

        var account = findAccount(id);

        try {

            var identity = apiClient.getIdentity(account);

            return mapper.toResponse(
                persistenceService.synchronize(
                    id,
                    account.getVersion(),
                    identity
                )
            );

        } catch (AwsServiceException exception) {

            String errorCode = exception.awsErrorDetails() == null
                ? ""
                : exception.awsErrorDetails().errorCode();

            if (INVALID_CREDENTIAL_ERRORS.contains(errorCode)) {

                persistenceService.markUnverified(
                    id,
                    account.getVersion()
                );
            }

            throw exception;
        }
    }

    public AwsAccountResponse verifyStored(Long id) {

        return synchronize(id);
    }

    public Map<String, Object> synchronizeAll() {

        var accounts = repository
            .findAllByOrderByAccountNameAsc();

        int successful = 0;

        List<Map<String, Object>> failures = new ArrayList<>();

        for (var account : accounts) {

            try {

                synchronize(account.getId());

                successful++;

            } catch (Exception exception) {

                log.warn(
                    "AWS account synchronization failed: {}",
                    account.getId()
                );

                failures.add(Map.of(
                    "accountId", account.getId(),
                    "accountName", account.getAccountName(),
                    "message", "Unable to synchronize AWS account"
                ));
            }
        }

        String status;

        if (accounts.isEmpty()) {
            status = "EMPTY";
        } else if (failures.isEmpty()) {
            status = "SUCCESS";
        } else if (successful == 0) {
            status = "FAILED";
        } else {
            status = "PARTIAL_SUCCESS";
        }

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("status", status);

        response.put("totalAccounts", accounts.size());

        response.put("successfulAccounts", successful);

        response.put("failedAccounts", failures.size());

        response.put("failures", failures);

        return response;
    }

    public AwsIdentityResponse getIdentity(Long id) {

        return apiClient.getIdentity(findAccount(id));
    }

    public List<AwsRegionResponse> getRegions(Long id) {

        return apiClient.getRegions(findAccount(id));
    }

    public Map<String, Object> getDetails(Long id) {

        var account = findAccount(id);

        return Map.of(
            "account", mapper.toResponse(account),
            "identity", apiClient.getIdentity(account)
        );
    }

    public List<AwsAccountResponse> getByStatus(
            boolean verified) {

        return repository.findByCredentialsVerified(verified)
            .stream()
            .map(mapper::toResponse)
            .toList();
    }

    public List<AwsAccountResponse> getByAuthenticationType(
            AwsAuthenticationType type) {

        return repository.findByAuthenticationType(type)
            .stream()
            .map(mapper::toResponse)
            .toList();
    }

    public void delete(Long id) {

        persistenceService.delete(id);
    }

    private AwsAccountEntity findAccount(Long id) {

        return repository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "AWS account not found"
            ));
    }
}