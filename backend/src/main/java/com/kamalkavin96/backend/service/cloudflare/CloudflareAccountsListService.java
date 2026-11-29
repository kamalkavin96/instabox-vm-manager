package com.kamalkavin96.backend.service.cloudflare;

import org.springframework.stereotype.Service;

import com.kamalkavin96.backend.client.cloudflare.CloudflareAccountClient;
import com.kamalkavin96.backend.dto.cloudflare.request.CreateAccountRequest;
import com.kamalkavin96.backend.dto.cloudflare.request.UpdateAccountName;

import lombok.RequiredArgsConstructor;
import tools.jackson.databind.JsonNode;

@Service
@RequiredArgsConstructor
public class CloudflareAccountsListService {

    private final CloudflareAccountClient cloudflareAccountClient;

    public JsonNode getAccountsList() {
        return cloudflareAccountClient.getAccountsList("apikey");
    }

    public JsonNode getAccountsDetails(String accId) {
        return cloudflareAccountClient.getAccountDetails(accId,
                "apikey");
    }

    public JsonNode createAccount(CreateAccountRequest createAccountRequest) {
        return cloudflareAccountClient.createAccount(
                createAccountRequest, "apikey");
    }

    public JsonNode updateAccountName(UpdateAccountName updateAccountName){
        return cloudflareAccountClient.updateAccountName(updateAccountName, "apikey");
    }

    public JsonNode deleteAccount (String accountId){
        return cloudflareAccountClient.deleteAccount(accountId, "apikey");
    }
}
