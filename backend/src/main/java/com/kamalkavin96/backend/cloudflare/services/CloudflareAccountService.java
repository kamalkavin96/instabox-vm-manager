package com.kamalkavin96.backend.cloudflare.services;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.cloudflare.client.CloudflareAccountApiClient;
import com.kamalkavin96.backend.cloudflare.dto.response.account.CloudflareAccountResponse;
import com.kamalkavin96.backend.cloudflare.dto.response.account.CloudflareAccountResponseDto;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareAccountEntity;
import com.kamalkavin96.backend.cloudflare.mapper.CloudflareAccountMapper;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareAccountRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
@Slf4j
@RequiredArgsConstructor
public class CloudflareAccountService {

    private final CloudflareAccountApiClient
            cloudflareAccountApiClient;

    private final CloudflareAccountRepository
            cloudflareAccountRepository;

    private final CloudflareAccountPersistenceService
            cloudflareAccountPersistenceService;

    private final ObjectMapper objectMapper;

    // --------------------------------------------------
    // Discover accessible Cloudflare accounts
    // --------------------------------------------------

    public List<CloudflareAccountResponseDto> discoverAccounts(
            String apiToken) {

        return cloudflareAccountApiClient.getAccounts(
                apiToken
        );
    }

    // --------------------------------------------------
    // Create account
    // --------------------------------------------------

    public CloudflareAccountResponse createAccount(

            String accountId,

            String apiToken

    ) {

        if (cloudflareAccountRepository.existsByAccountId(
                accountId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cloudflare account already registered"
            );
        }

        JsonNode accountDetails =
                cloudflareAccountApiClient.getAccountDetails(
                        accountId,
                        apiToken
                );

        CloudflareAccountResponseDto account =
                toAccountDto(
                        accountId,
                        accountDetails
                );

        return cloudflareAccountPersistenceService.createAccount(

                account,

                toMap(accountDetails),

                apiToken
        );
    }

    // --------------------------------------------------
    // Update account API token
    // --------------------------------------------------

    public CloudflareAccountResponse updateAccount(

            String accountId,

            String apiToken

    ) {

        getAccountEntity(accountId);

        JsonNode accountDetails =
                cloudflareAccountApiClient.getAccountDetails(
                        accountId,
                        apiToken
                );

        CloudflareAccountResponseDto account =
                toAccountDto(
                        accountId,
                        accountDetails
                );

        return cloudflareAccountPersistenceService.updateAccount(

                accountId,

                account,

                toMap(accountDetails),

                apiToken
        );
    }

    // --------------------------------------------------
    // Get all registered accounts
    // --------------------------------------------------

    @Transactional(readOnly = true)
    public List<CloudflareAccountResponse> getAllAccounts() {

        return CloudflareAccountMapper.toResponseList(

                cloudflareAccountRepository
                        .findAllByOrderByNameAsc()
        );
    }

    // --------------------------------------------------
    // Get account by database ID
    // --------------------------------------------------

    @Transactional(readOnly = true)
    public CloudflareAccountResponse getAccountById(
            Long id) {

        return cloudflareAccountRepository

                .findById(id)

                .map(CloudflareAccountMapper::toResponse)

                .orElseThrow(() ->
                        new ResponseStatusException(

                                HttpStatus.NOT_FOUND,

                                "Cloudflare account not found: "
                                        + id
                        )
                );
    }

    // --------------------------------------------------
    // Get account by Cloudflare account ID
    // --------------------------------------------------

    @Transactional(readOnly = true)
    public CloudflareAccountResponse getAccountByAccountId(
            String accountId) {

        return CloudflareAccountMapper.toResponse(
                getAccountEntity(accountId)
        );
    }

    // --------------------------------------------------
    // Get complete stored account metadata
    // --------------------------------------------------

    @Transactional(readOnly = true)
    public Map<String, Object> getAccountDetails(
            String accountId) {

        return getAccountEntity(accountId)
                .getAccountDetails();
    }

    // --------------------------------------------------
    // Synchronize account with Cloudflare
    // --------------------------------------------------

    public CloudflareAccountResponse syncAccount(
            String accountId) {

        CloudflareAccountEntity entity =
                getAccountEntity(accountId);

        String apiToken = entity.getApiToken();

        JsonNode accountDetails =
                cloudflareAccountApiClient.getAccountDetails(

                        accountId,

                        apiToken
                );

        CloudflareAccountResponseDto account =
                toAccountDto(
                        accountId,
                        accountDetails
                );

        return cloudflareAccountPersistenceService.syncAccount(

                accountId,

                account,

                toMap(accountDetails),

                apiToken
        );
    }

    // --------------------------------------------------
    // Delete registered account
    // --------------------------------------------------

    public void deleteAccount(String accountId) {

        cloudflareAccountPersistenceService.deleteAccount(
                accountId
        );
    }

    // --------------------------------------------------
    // Verify user-owned API token
    // --------------------------------------------------

    public JsonNode verifyUserToken(String accountId) {

        CloudflareAccountEntity account =
                getAccountEntity(accountId);

        return cloudflareAccountApiClient.verifyUserToken(
                account.getApiToken()
        );
    }

    // --------------------------------------------------
    // Verify account-owned API token
    // --------------------------------------------------

    public JsonNode verifyAccountToken(String accountId) {

        CloudflareAccountEntity account =
                getAccountEntity(accountId);

        return cloudflareAccountApiClient.verifyAccountToken(

                accountId,

                account.getApiToken()
        );
    }

    // --------------------------------------------------
    // Get live account members
    // --------------------------------------------------

    public JsonNode getAccountMembers(String accountId) {

        CloudflareAccountEntity account =
                getAccountEntity(accountId);

        return cloudflareAccountApiClient.getAccountMembers(

                accountId,

                account.getApiToken()
        );
    }

    // --------------------------------------------------
    // Get live account roles
    // --------------------------------------------------

    public JsonNode getAccountRoles(String accountId) {

        CloudflareAccountEntity account =
                getAccountEntity(accountId);

        return cloudflareAccountApiClient.getAccountRoles(

                accountId,

                account.getApiToken()
        );
    }

    // --------------------------------------------------
    // Get live account subscriptions
    // --------------------------------------------------

    public JsonNode getAccountSubscriptions(String accountId) {

        CloudflareAccountEntity account =
                getAccountEntity(accountId);

        return cloudflareAccountApiClient.getAccountSubscriptions(

                accountId,

                account.getApiToken()
        );
    }

    // --------------------------------------------------
    // Get account entity
    // --------------------------------------------------

    private CloudflareAccountEntity getAccountEntity(
            String accountId) {

        return cloudflareAccountRepository

                .findByAccountId(accountId)

                .orElseThrow(() ->
                        new ResponseStatusException(

                                HttpStatus.NOT_FOUND,

                                "Cloudflare account not found: "
                                        + accountId
                        )
                );
    }

    // --------------------------------------------------
    // Convert and validate Cloudflare account response
    // --------------------------------------------------

    private CloudflareAccountResponseDto toAccountDto(

            String accountId,

            JsonNode accountDetails

    ) {

        if (accountDetails == null
                || !accountDetails.isObject()) {

            throw new ResponseStatusException(

                    HttpStatus.BAD_GATEWAY,

                    "Invalid Cloudflare account response"
            );
        }

        CloudflareAccountResponseDto account =
                objectMapper.treeToValue(

                        accountDetails,

                        CloudflareAccountResponseDto.class
                );

        if (account == null
                || account.id() == null
                || !accountId.equals(account.id())) {

            throw new ResponseStatusException(

                    HttpStatus.BAD_GATEWAY,

                    "Unexpected Cloudflare account identifier"
            );
        }

        return account;
    }

    // --------------------------------------------------
    // JsonNode to JSONB compatible Map
    // --------------------------------------------------

    private Map<String, Object> toMap(JsonNode jsonNode) {

        if (jsonNode == null || jsonNode.isNull()) {

            return null;
        }

        return objectMapper.convertValue(

                jsonNode,

                new TypeReference<Map<String, Object>>() {
                }
        );
    }
}