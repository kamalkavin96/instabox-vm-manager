package com.kamalkavin96.backend.gcp.services.organization;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.google.auth.oauth2.ServiceAccountCredentials;
import com.kamalkavin96.backend.gcp.client.organization.GcpOrganizationApiClient;
import com.kamalkavin96.backend.gcp.dto.request.organization.GcpAccountRequest;
import com.kamalkavin96.backend.gcp.dto.response.organization.GcpAccountResponse;
import com.kamalkavin96.backend.gcp.dto.response.organization.GcpOrganizationResponse;
import com.kamalkavin96.backend.gcp.entity.organization.GcpAccountEntity;
import com.kamalkavin96.backend.gcp.entity.organization.GcpOrganizationEntity;
import com.kamalkavin96.backend.gcp.repository.organization.GcpAccountRepository;
import com.kamalkavin96.backend.gcp.repository.organization.GcpOrganizationRepository;
import com.kamalkavin96.backend.gcp.security.GcpAuthenticationService;
import com.kamalkavin96.backend.gcp.security.GcpEncryptionService;

import lombok.RequiredArgsConstructor;
import tools.jackson.databind.JsonNode;

@Service
@RequiredArgsConstructor
public class GcpOrganizationService {

    private final GcpAccountRepository accountRepository;

    private final GcpOrganizationRepository organizationRepository;

    private final GcpOrganizationApiClient apiClient;

    private final GcpAuthenticationService authenticationService;

    private final GcpEncryptionService encryptionService;

    private final GcpOrganizationPersistenceService persistenceService;

    public GcpAccountResponse registerAccount(
            GcpAccountRequest request) {

        ServiceAccountCredentials credentials =
                authenticationService.createCredentials(
                        request.credentialsJson()
                );

        if (accountRepository.existsByClientEmail(
                credentials.getClientEmail())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "GCP service account already registered"
            );
        }

        List<JsonNode> organizations =
                discoverOrganizations(credentials);

        GcpAccountEntity account = new GcpAccountEntity();

        account.setAccountName(request.accountName());
        account.setClientEmail(credentials.getClientEmail());
        account.setHomeProjectId(credentials.getProjectId());
        account.setPrivateKeyId(credentials.getPrivateKeyId());

        account.setEncryptedCredentials(
                encryptionService.encrypt(request.credentialsJson())
        );

        account.setCredentialsVerified(true);
        account.setVerifiedAt(now());
        account.setCreatedAt(now());
        account.setUpdatedAt(now());
        account.setSyncedAt(now());

        return toAccountResponse(
                persistenceService.register(
                        account,
                        organizations
                )
        );
    }

    public Map<String, Object> verifyCredentials(
            GcpAccountRequest request) {

        ServiceAccountCredentials credentials =
                authenticationService.createCredentials(
                        request.credentialsJson()
                );

        List<JsonNode> organizations =
                discoverOrganizations(credentials);

        return Map.of(
                "verified", true,
                "clientEmail", credentials.getClientEmail(),
                "homeProjectId", credentials.getProjectId(),
                "organizationCount", organizations.size(),
                "organizations", organizations
        );
    }

    public GcpAccountResponse updateAccount(
            Long accountId,
            GcpAccountRequest request) {

        GcpAccountEntity existing = findAccount(accountId);

        ServiceAccountCredentials credentials =
                authenticationService.createCredentials(
                        request.credentialsJson()
                );

        if (!Objects.equals(
                existing.getClientEmail(),
                credentials.getClientEmail())
                || !Objects.equals(
                        existing.getHomeProjectId(),
                        credentials.getProjectId())) {

            throw new IllegalArgumentException(
                    "Register a new account for a different service account"
            );
        }

        List<JsonNode> organizations =
                discoverOrganizations(credentials);

        GcpAccountEntity replacement = new GcpAccountEntity();

        replacement.setId(accountId);
        replacement.setAccountName(request.accountName());
        replacement.setPrivateKeyId(credentials.getPrivateKeyId());

        replacement.setEncryptedCredentials(
                encryptionService.encrypt(request.credentialsJson())
        );

        GcpAccountEntity updated =
                persistenceService.updateCredentials(
                        replacement,
                        existing.getVersion(),
                        organizations
                );

        authenticationService.invalidate(accountId);

        return toAccountResponse(updated);
    }

    public List<GcpAccountResponse> getAccounts() {

        return accountRepository
                .findAllByOrderByAccountNameAsc()
                .stream()
                .map(this::toAccountResponse)
                .toList();
    }

    public GcpAccountResponse getAccount(Long accountId) {

        return toAccountResponse(findAccount(accountId));
    }

    public List<GcpOrganizationResponse> getOrganizations() {

        return organizationRepository
                .findAllByOrderByDisplayNameAsc()
                .stream()
                .map(this::toOrganizationResponse)
                .toList();
    }

    public List<GcpOrganizationResponse> getOrganizationsByAccount(
            Long accountId) {

        findAccount(accountId);

        return organizationRepository
                .findByAccountIdOrderByDisplayNameAsc(accountId)
                .stream()
                .map(this::toOrganizationResponse)
                .toList();
    }

    public GcpOrganizationResponse getOrganizationById(Long id) {

        return organizationRepository.findById(id)
                .map(this::toOrganizationResponse)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "GCP organization not found"
                ));
    }

    public GcpOrganizationResponse getOrganization(
            Long accountId,
            String organizationId) {

        return organizationRepository
                .findByAccountIdAndOrganizationId(
                        accountId,
                        organizationId
                )
                .map(this::toOrganizationResponse)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "GCP organization not found"
                ));
    }

    public JsonNode getOrganizationDetails(
            Long accountId,
            String organizationId) {

        return apiClient.getOrganization(
                accountId,
                organizationId
        );
    }

    public int syncOrganizations(Long accountId) {

        GcpAccountEntity account = findAccount(accountId);

        List<JsonNode> organizations =
                apiClient.searchOrganizations(accountId);

        return persistenceService.synchronize(
                accountId,
                account.getVersion(),
                organizations
        );
    }

    public GcpOrganizationResponse syncOrganization(
            Long accountId,
            String organizationId) {

        GcpAccountEntity account = findAccount(accountId);

        JsonNode organization = apiClient.getOrganization(
                accountId,
                organizationId
        );

        return toOrganizationResponse(
                persistenceService.synchronizeOrganization(
                        accountId,
                        account.getVersion(),
                        organization
                )
        );
    }

    public Map<String, Object> syncAllOrganizations() {

        List<GcpAccountEntity> accounts =
                accountRepository.findAll();

        List<Map<String, Object>> failures = new ArrayList<>();

        int successful = 0;
        int synchronizedOrganizations = 0;

        for (GcpAccountEntity account : accounts) {

            try {

                synchronizedOrganizations +=
                        syncOrganizations(account.getId());

                successful++;

            } catch (Exception exception) {

                failures.add(Map.of(
                        "accountId", account.getId(),
                        "accountName", account.getAccountName(),
                        "message", "Organization synchronization failed"
                ));
            }
        }

        String status = accounts.isEmpty()
                ? "EMPTY"
                : failures.isEmpty()
                        ? "SUCCESS"
                        : successful == 0
                                ? "FAILED"
                                : "PARTIAL_SUCCESS";

        return Map.of(
                "status", status,
                "totalAccounts", accounts.size(),
                "successfulAccounts", successful,
                "failedAccounts", failures.size(),
                "synchronizedOrganizations",
                        synchronizedOrganizations,
                "failures", failures
        );
    }

    public JsonNode getIamPolicy(
            Long accountId,
            String organizationId) {

        return apiClient.getIamPolicy(
                accountId,
                organizationId
        );
    }

    public JsonNode testIamPermissions(
            Long accountId,
            String organizationId,
            List<String> permissions) {

        return apiClient.testIamPermissions(
                accountId,
                organizationId,
                permissions
        );
    }

    public void deleteAccount(Long accountId) {

        persistenceService.deleteAccount(accountId);

        authenticationService.invalidate(accountId);
    }

    private List<JsonNode> discoverOrganizations(
            ServiceAccountCredentials credentials) {

        String accessToken =
                authenticationService.getAccessToken(credentials);

        return apiClient.searchOrganizations(accessToken);
    }

    private GcpAccountEntity findAccount(Long accountId) {

        return accountRepository.findById(accountId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "GCP account not found"
                ));
    }

    private GcpAccountResponse toAccountResponse(
            GcpAccountEntity entity) {

        return new GcpAccountResponse(
                entity.getId(),
                entity.getAccountName(),
                entity.getClientEmail(),
                entity.getHomeProjectId(),
                entity.getPrivateKeyId(),
                entity.isCredentialsVerified(),
                entity.getOrganizationCount(),
                entity.getVerifiedAt(),
                entity.getSyncedAt(),
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }

    private GcpOrganizationResponse toOrganizationResponse(
            GcpOrganizationEntity entity) {

        return new GcpOrganizationResponse(
                entity.getId(),
                entity.getAccountId(),
                entity.getOrganizationId(),
                entity.getResourceName(),
                entity.getDisplayName(),
                entity.getState(),
                entity.getDirectoryCustomerId(),
                entity.getEtag(),
                entity.getOrganizationCreatedAt(),
                entity.getOrganizationUpdatedAt(),
                entity.getOrganizationDeletedAt(),
                entity.getSyncedAt()
        );
    }

    private OffsetDateTime now() {

        return OffsetDateTime.now(ZoneOffset.UTC);
    }
}