package com.kamalkavin96.backend.aiven.client.account;

import com.kamalkavin96.backend.aiven.dto.client.account.request.AivenAccountCreateRequest;
import com.kamalkavin96.backend.aiven.dto.client.account.request.AivenAccountUpdateRequest;
import com.kamalkavin96.backend.aiven.dto.client.account.response.AivenAccountDto;
import com.kamalkavin96.backend.aiven.dto.client.account.response.AivenAccountListResponse;
import com.kamalkavin96.backend.aiven.dto.client.account.response.AivenAccountResponse;
import com.kamalkavin96.backend.aiven.dto.common.AivenErrorDto;
import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;
import com.kamalkavin96.backend.aiven.exception.AivenApiException;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.List;

import static com.kamalkavin96.backend.aiven.constants.AivenApiConstants.*;

@Component
public class AivenAccountApiClient {

    private final RestClient restClient;

    public AivenAccountApiClient(
            @Qualifier("aivenRestClient") RestClient restClient) {

        this.restClient = restClient;
    }

    public AivenAccountListResponse getAccounts(
            String apiToken) {

        AivenAccountListResponse response = restClient.get()
                .uri(ACCOUNT)
                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))
                .retrieve()
                .body(AivenAccountListResponse.class);

        if (response == null) {
            throw invalidResponse();
        }

        validateErrors(response.errors());

        if (response.accounts() == null) {
            throw invalidResponse();
        }

        response.accounts().forEach(this::validateAccount);

        return response;
    }

    public AivenAccountResponse getAccount(
            String apiToken,
            String accountId) {

        AivenAccountResponse response = restClient.get()
                .uri(ACCOUNT_DETAILS, accountId)
                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))
                .retrieve()
                .body(AivenAccountResponse.class);

        return validateAccountResponse(response);
    }

    public AivenAccountResponse createAccount(
            String apiToken,
            AivenAccountCreateRequest request) {

        AivenAccountResponse response = restClient.post()
                .uri(ACCOUNT)
                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(AivenAccountResponse.class);

        return validateAccountResponse(response);
    }

    public AivenAccountResponse updateAccount(
            String apiToken,
            String accountId,
            AivenAccountUpdateRequest request) {

        AivenAccountResponse response = restClient.put()
                .uri(ACCOUNT_DETAILS, accountId)
                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(AivenAccountResponse.class);

        return validateAccountResponse(response);
    }

    public AivenMessageResponse deleteAccount(
            String apiToken,
            String accountId) {

        AivenMessageResponse response = restClient.delete()
                .uri(ACCOUNT_DETAILS, accountId)
                .header(
                        HttpHeaders.AUTHORIZATION,
                        authorization(apiToken))
                .retrieve()
                .body(AivenMessageResponse.class);

        if (response == null) {
            throw invalidResponse();
        }

        validateErrors(response.errors());

        return response;
    }

    private String authorization(String apiToken) {

        if (apiToken == null || apiToken.isBlank()) {

            throw new AivenApiException(
                    400,
                    "missing_api_token",
                    "Aiven API token is required");
        }

        return AUTH_PREFIX + apiToken;
    }

    private AivenAccountResponse validateAccountResponse(
            AivenAccountResponse response) {

        if (response == null) {
            throw invalidResponse();
        }

        validateErrors(response.errors());

        validateAccount(response.account());

        return response;
    }

    private void validateAccount(AivenAccountDto account) {

        if (account == null ||
                account.accountId() == null ||
                account.accountId().isBlank() ||
                account.accountName() == null ||
                account.accountName().isBlank()) {

            throw invalidResponse();
        }
    }

    private void validateErrors(List<AivenErrorDto> errors) {

        if (errors != null && !errors.isEmpty()) {

            throw new AivenApiException(
                    502,
                    "aiven_response_error",
                    "Aiven returned an unsuccessful response");
        }
    }

    private AivenApiException invalidResponse() {

        return new AivenApiException(
                502,
                "invalid_aiven_response",
                "Invalid response received from Aiven");
    }
}