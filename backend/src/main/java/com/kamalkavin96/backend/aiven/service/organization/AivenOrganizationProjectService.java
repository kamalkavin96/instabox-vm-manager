package com.kamalkavin96.backend.aiven.service.organization;

import com.kamalkavin96.backend.aiven.client.organization.AivenOrganizationProjectApiClient;

import com.kamalkavin96.backend.aiven.dto.client.project.response.AivenProjectDto;

import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialService;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AivenOrganizationProjectService {

    private final AivenOrganizationProjectApiClient apiClient;

    private final AivenCredentialService credentialService;

    public List<AivenProjectDto> getProjects(

            Long credentialId,

            String organizationId,

            String billingGroupId) {

        String apiToken = credentialService.getApiToken(credentialId);

        return apiClient.getProjects(
                apiToken,
                organizationId,
                billingGroupId);
    }
}