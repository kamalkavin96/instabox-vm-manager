package com.kamalkavin96.backend.aiven.client.account;

import com.kamalkavin96.backend.aiven.dto.client.account.request.AivenAuthenticationRequest;
import com.kamalkavin96.backend.aiven.dto.client.account.response.AivenAuthenticationDto;
import com.kamalkavin96.backend.aiven.dto.client.account.response.AivenAuthenticationResponse;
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
public class AivenAccountAuthenticationApiClient {

    private final RestClient restClient;

    public AivenAccountAuthenticationApiClient(
            @Qualifier("aivenRestClient")
            RestClient restClient) {

        this.restClient = restClient;
    }

    public List<AivenAuthenticationDto> getAuthenticationMethods(
            String apiToken,
            String accountId) {

        var response = restClient.get()
                .uri(ACCOUNT_AUTHENTICATION, accountId)
                .header(
                        HttpHeaders.AUTHORIZATION,
                        AUTH_PREFIX + apiToken
                )
                .retrieve()
                .body(AivenAuthenticationResponse.Multiple.class);

        if (response == null) {
            throw invalidResponse();
        }

        validateErrors(response.errors());

        if (response.authenticationMethods() == null) {
            throw invalidResponse();
        }

        response.authenticationMethods()
                .forEach(this::validateMethod);

        return response.authenticationMethods();
    }

    public AivenAuthenticationDto getAuthenticationMethod(
            String apiToken,
            String accountId,
            String methodId) {

        var response = restClient.get()
                .uri(
                        ACCOUNT_AUTHENTICATION_DETAILS,
                        accountId,
                        methodId
                )
                .header(
                        HttpHeaders.AUTHORIZATION,
                        AUTH_PREFIX + apiToken
                )
                .retrieve()
                .body(AivenAuthenticationResponse.Single.class);

        return validateResponse(response);
    }

    public AivenAuthenticationDto createAuthenticationMethod(
            String apiToken,
            String accountId,
            AivenAuthenticationRequest request) {

        var response = restClient.post()
                .uri(ACCOUNT_AUTHENTICATION, accountId)
                .header(
                        HttpHeaders.AUTHORIZATION,
                        AUTH_PREFIX + apiToken
                )
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(AivenAuthenticationResponse.Single.class);

        return validateResponse(response);
    }

    public AivenAuthenticationDto updateAuthenticationMethod(
            String apiToken,
            String accountId,
            String methodId,
            AivenAuthenticationRequest request) {

        var response = restClient.put()
                .uri(
                        ACCOUNT_AUTHENTICATION_DETAILS,
                        accountId,
                        methodId
                )
                .header(
                        HttpHeaders.AUTHORIZATION,
                        AUTH_PREFIX + apiToken
                )
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(AivenAuthenticationResponse.Single.class);

        return validateResponse(response);
    }

    public AivenMessageResponse deleteAuthenticationMethod(
            String apiToken,
            String accountId,
            String methodId) {

        var response = restClient.delete()
                .uri(
                        ACCOUNT_AUTHENTICATION_DETAILS,
                        accountId,
                        methodId
                )
                .header(
                        HttpHeaders.AUTHORIZATION,
                        AUTH_PREFIX + apiToken
                )
                .retrieve()
                .body(AivenMessageResponse.class);

        if (response == null) {
            throw invalidResponse();
        }

        validateErrors(response.errors());

        return response;
    }

    private AivenAuthenticationDto validateResponse(
            AivenAuthenticationResponse.Single response) {

        if (response == null) {
            throw invalidResponse();
        }

        validateErrors(response.errors());

        validateMethod(response.authenticationMethod());

        return response.authenticationMethod();
    }

    private void validateMethod(
            AivenAuthenticationDto method) {

        if (method == null ||
                method.authenticationMethodId() == null ||
                method.authenticationMethodId().isBlank()) {

            throw invalidResponse();
        }
    }

    private void validateErrors(
            List<AivenErrorDto> errors) {

        if (errors != null && !errors.isEmpty()) {

            throw new AivenApiException(
                    502,
                    "aiven_authentication_error",
                    "Aiven authentication operation failed"
            );
        }
    }

    private AivenApiException invalidResponse() {

        return new AivenApiException(
                502,
                "invalid_aiven_response",
                "Invalid authentication response from Aiven"
        );
    }
}