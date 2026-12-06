package com.kamalkavin96.backend.cloudflare.client;

import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.kamalkavin96.backend.cloudflare.dto.common.CloudflareApiResponse;
import com.kamalkavin96.backend.cloudflare.dto.response.account.CloudflareAccountResponseDto;
import com.kamalkavin96.backend.cloudflare.exception.CloudflareApiException;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Component
public class CloudflareAccountApiClient {

    private static final int PAGE_SIZE = 50;

    private static final int MAX_PAGES = 1000;

    private final RestClient restClient;

    private final ObjectMapper objectMapper;

    public CloudflareAccountApiClient(

            @Qualifier("cloudflareRestClient")
            RestClient restClient,

            ObjectMapper objectMapper

    ) {

        this.restClient = restClient;
        this.objectMapper = objectMapper;
    }

    // --------------------------------------------------
    // Verify user-owned API token
    // --------------------------------------------------

    public JsonNode verifyUserToken(String apiToken) {

        return getResult(
                "/user/tokens/verify",
                apiToken
        );
    }

    // --------------------------------------------------
    // Verify account-owned API token
    // --------------------------------------------------

    public JsonNode verifyAccountToken(
            String accountId,
            String apiToken) {

        CloudflareApiResponse<JsonNode> response =
                restClient.get()

                        .uri(
                                "/accounts/{accountId}/tokens/verify",
                                accountId
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .retrieve()

                        .body(
                                new ParameterizedTypeReference<
                                        CloudflareApiResponse<JsonNode>>() {
                                }
                        );

        return extractResult(response);
    }

    // --------------------------------------------------
    // Get current user
    // --------------------------------------------------

    public JsonNode getCurrentUser(String apiToken) {

        return getResult(
                "/user",
                apiToken
        );
    }

    // --------------------------------------------------
    // Get all accessible Cloudflare accounts
    // --------------------------------------------------

    public List<CloudflareAccountResponseDto> getAccounts(
            String apiToken) {

        List<CloudflareAccountResponseDto> accounts =
                new ArrayList<>();

        int page = 1;

        while (page <= MAX_PAGES) {

            int currentPage = page;

            CloudflareApiResponse<
                    List<CloudflareAccountResponseDto>> response =

                    restClient.get()

                            .uri(uriBuilder -> uriBuilder

                                    .path("/accounts")

                                    .queryParam(
                                            "page",
                                            currentPage
                                    )

                                    .queryParam(
                                            "per_page",
                                            PAGE_SIZE
                                    )

                                    .build()
                            )

                            .headers(headers ->
                                    headers.setBearerAuth(apiToken))

                            .retrieve()

                            .body(
                                    new ParameterizedTypeReference<
                                            CloudflareApiResponse<
                                                    List<CloudflareAccountResponseDto>>>() {
                                    }
                            );

            List<CloudflareAccountResponseDto> result =
                    extractResult(response);

            accounts.addAll(result);

            CloudflareApiResponse.ResultInfo resultInfo =
                    response.resultInfo();

            if (resultInfo != null) {

                if (resultInfo.totalPages() != null
                        && resultInfo.totalPages() > 0) {

                    if (page >= resultInfo.totalPages()) {

                        return accounts;
                    }

                } else if (resultInfo.totalCount() != null) {

                    if (accounts.size() >= resultInfo.totalCount()) {

                        return accounts;
                    }

                } else if (result.size() < PAGE_SIZE) {

                    return accounts;
                }

            } else if (result.size() < PAGE_SIZE) {

                return accounts;
            }

            if (result.isEmpty()) {

                throw new CloudflareApiException(
                        502,
                        "Unexpected empty account page"
                );
            }

            page++;
        }

        throw new CloudflareApiException(
                502,
                "Cloudflare account pagination limit exceeded"
        );
    }

    // --------------------------------------------------
    // Get account as typed DTO
    // --------------------------------------------------

    public CloudflareAccountResponseDto getAccount(

            String accountId,

            String apiToken

    ) {

        JsonNode accountDetails =
                getAccountDetails(accountId, apiToken);

        return objectMapper.treeToValue(

                accountDetails,

                CloudflareAccountResponseDto.class
        );
    }

    // --------------------------------------------------
    // Get raw account details
    // --------------------------------------------------

    public JsonNode getAccountDetails(

            String accountId,

            String apiToken

    ) {

        CloudflareApiResponse<JsonNode> response =

                restClient.get()

                        .uri(
                                "/accounts/{accountId}",
                                accountId
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .retrieve()

                        .body(
                                new ParameterizedTypeReference<
                                        CloudflareApiResponse<JsonNode>>() {
                                }
                        );

        JsonNode result = extractResult(response);

        if (!result.isObject()) {

            throw new CloudflareApiException(
                    502,
                    "Invalid Cloudflare account response"
            );
        }

        return result;
    }

    // --------------------------------------------------
    // Get account members
    // --------------------------------------------------

    public JsonNode getAccountMembers(

            String accountId,

            String apiToken

    ) {

        return getAccountResource(
                accountId,
                apiToken,
                "members"
        );
    }

    // --------------------------------------------------
    // Get account roles
    // --------------------------------------------------

    public JsonNode getAccountRoles(

            String accountId,

            String apiToken

    ) {

        return getAccountResource(
                accountId,
                apiToken,
                "roles"
        );
    }

    // --------------------------------------------------
    // Get account subscriptions
    // --------------------------------------------------

    public JsonNode getAccountSubscriptions(

            String accountId,

            String apiToken

    ) {

        return getAccountResource(
                accountId,
                apiToken,
                "subscriptions"
        );
    }

    // --------------------------------------------------
    // Common account resource request
    // --------------------------------------------------

    private JsonNode getAccountResource(

            String accountId,

            String apiToken,

            String resource

    ) {

        CloudflareApiResponse<JsonNode> response =

                restClient.get()

                        .uri(
                                "/accounts/{accountId}/{resource}",
                                accountId,
                                resource
                        )

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .retrieve()

                        .body(
                                new ParameterizedTypeReference<
                                        CloudflareApiResponse<JsonNode>>() {
                                }
                        );

        return extractResult(response);
    }

    // --------------------------------------------------
    // Common GET request
    // --------------------------------------------------

    private JsonNode getResult(

            String endpoint,

            String apiToken

    ) {

        CloudflareApiResponse<JsonNode> response =

                restClient.get()

                        .uri(endpoint)

                        .headers(headers ->
                                headers.setBearerAuth(apiToken))

                        .retrieve()

                        .body(
                                new ParameterizedTypeReference<
                                        CloudflareApiResponse<JsonNode>>() {
                                }
                        );

        return extractResult(response);
    }

    // --------------------------------------------------
    // Validate common Cloudflare response
    // --------------------------------------------------

    private <T> T extractResult(
            CloudflareApiResponse<T> response) {

        if (response == null) {

            throw new CloudflareApiException(
                    502,
                    "Empty Cloudflare API response"
            );
        }

        if (!Boolean.TRUE.equals(response.success())) {

            throw new CloudflareApiException(
                    502,
                    "Cloudflare API returned success=false"
            );
        }

        if (response.result() == null) {

            throw new CloudflareApiException(
                    502,
                    "Cloudflare API result is missing"
            );
        }

        return response.result();
    }
}