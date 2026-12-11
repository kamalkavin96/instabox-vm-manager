package com.kamalkavin96.backend.aiven.controller.account;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.kamalkavin96.backend.aiven.client.AivenAccountApiClient;
import com.kamalkavin96.backend.aiven.client.AivenOrganizationApiClient;
import com.kamalkavin96.backend.aiven.client.AivenProjectApiClient;
import com.kamalkavin96.backend.aiven.client.AivenServiceApiClient;

import com.kamalkavin96.backend.aiven.dto.client.response.AivenAccountDetailResponse;
import com.kamalkavin96.backend.aiven.dto.client.response.AivenOrganizationListResponse;
import com.kamalkavin96.backend.aiven.dto.client.response.AivenProjectListResponse;
import com.kamalkavin96.backend.aiven.dto.client.response.AivenServiceListResponse;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.RequiredArgsConstructor;
import lombok.ToString;

@Data
@AllArgsConstructor
@NoArgsConstructor
class RequestData {

    @ToString.Exclude
    private String token;
}

@RestController
@RequestMapping("/test")
@RequiredArgsConstructor
public class AivenAccountController {

    private final AivenAccountApiClient aivenAccountApiClient;
    private final AivenOrganizationApiClient aivenOrganizationApiClient;
    private final AivenProjectApiClient aivenProjectApiClient;
    private final AivenServiceApiClient aivenServiceApiClient;

    @PostMapping("/acc")
    public AivenAccountDetailResponse getAcc(
            @RequestBody RequestData request) {

        return aivenAccountApiClient.getAccountByToken(
                request.getToken()
        );
    }

    @PostMapping("/org")
    public AivenOrganizationListResponse getOrg(
            @RequestBody RequestData request) {

        return aivenOrganizationApiClient.getOrganizationByToken(
                request.getToken()
        );
    }

    @PostMapping("/org/{organizationId}/projects")
    public AivenProjectListResponse getProjects(
            @RequestBody RequestData request,
            @PathVariable("organizationId") String organizationId) {

        return aivenProjectApiClient.getProjectsByOrganizationId(
                request.getToken(),
                organizationId
        );
    }

    @PostMapping("/project/{projectId}/services")
    public AivenServiceListResponse getServices(
            @RequestBody RequestData request,
            @PathVariable("projectId") String projectId,
            @RequestParam(
                    name = "includeSecrets",
                    defaultValue = "false"
            ) boolean includeSecrets) {

        return aivenServiceApiClient.getServicesByProjectId(
                request.getToken(),
                projectId,
                includeSecrets
        );
    }
}