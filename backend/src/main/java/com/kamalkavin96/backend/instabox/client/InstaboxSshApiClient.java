package com.kamalkavin96.backend.instabox.client;

import com.kamalkavin96.backend.instabox.dto.client.request.ssh.IssueTokenRequestDto;
import com.kamalkavin96.backend.instabox.dto.client.response.ssh.InstaboxSshMetaResponseDto;
import com.kamalkavin96.backend.instabox.dto.client.response.ssh.InstaboxSshTockenResponseDto;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class InstaboxSshApiClient {
    private final RestClient instaboxRestClient;

    public InstaboxSshApiClient(
            @Qualifier("instaboxRestClient")
            RestClient instaboxRestClient
    ) {
        this.instaboxRestClient = instaboxRestClient;
    }

    public InstaboxSshMetaResponseDto getSandboxSshMeta(String machineId, String apiKey) {
        return instaboxRestClient
                .get()
                .uri("/machines/{machineId}/ssh-tokens", machineId)
                .header("X-API-Key", apiKey)
                .retrieve()
                .body(InstaboxSshMetaResponseDto.class);
    }

    public InstaboxSshTockenResponseDto issueSshToken(String machineId, String apiKey, IssueTokenRequestDto request) {
        return instaboxRestClient
                .post()
                .uri("/machines/{id}/ssh-tokens", machineId)
                .header("Authorization", "Bearer " + apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(InstaboxSshTockenResponseDto.class);
    }

    public boolean revokeSshToken(String machineId, String tokenId, String apiKey) {
        return instaboxRestClient
                .delete()
                .uri("/machines/{id}/ssh-tokens/{tokenId}", machineId, tokenId)
                .header("Authorization", "Bearer " + apiKey)
                .retrieve()
                .toBodilessEntity()
                .getStatusCode()
                .equals(HttpStatus.NO_CONTENT);
    }

    public InstaboxSshTockenResponseDto issueCloudManagerSshToken(String machineId, String machineName, String apiKey) {
        IssueTokenRequestDto request = new IssueTokenRequestDto();
        request.setName(machineName + "-ssh-cloud-manager");
        request.setNoExpiry(true);
        request.setTtlSeconds(null);
        request.setBackground(false);
        return issueSshToken(machineId, apiKey, request);
    }

    public InstaboxSshTockenResponseDto issueCloudManagerSftpToken(
            String machineId,
            String machineName,
            String apiKey
    ) {
        IssueTokenRequestDto request = new IssueTokenRequestDto();
        request.setName(machineName + "-sftp-cloud-manager");
        request.setNoExpiry(true);
        request.setTtlSeconds(null);
        request.setBackground(false);
        return issueSshToken(machineId, apiKey, request);
    }
}
