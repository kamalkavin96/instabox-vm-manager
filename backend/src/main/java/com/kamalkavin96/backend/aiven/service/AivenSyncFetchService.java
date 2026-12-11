package com.kamalkavin96.backend.aiven.service;

import java.util.List;
import java.util.Objects;

import org.springframework.stereotype.Service;

import com.kamalkavin96.backend.aiven.client.*;
import com.kamalkavin96.backend.aiven.dto.sync.AivenSyncSnapshot;
import com.kamalkavin96.backend.aiven.dto.sync.AivenSyncSnapshot.OrganizationSnapshot;
import com.kamalkavin96.backend.aiven.dto.sync.AivenSyncSnapshot.ProjectSnapshot;
import com.kamalkavin96.backend.aiven.dto.client.response.AivenOrganizationListResponse.OrganizationDetails;
import com.kamalkavin96.backend.aiven.dto.client.response.AivenProjectListResponse.ProjectDetails;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AivenSyncFetchService {

    private final AivenAccountApiClient accountApiClient;
    private final AivenOrganizationApiClient organizationApiClient;
    private final AivenProjectApiClient projectApiClient;
    private final AivenServiceApiClient serviceApiClient;

    public AivenSyncSnapshot fetchAccount(String token) {

        var account = Objects.requireNonNull(accountApiClient.getAccountByToken(token)).getUser();
        var organizations = Objects.requireNonNull(organizationApiClient.getOrganizationByToken(token)).getOrganizations();
        List<OrganizationSnapshot> snapshots = Objects.requireNonNull(organizations)
                .stream()
                .map(org -> fetchOrganization(token, org))
                .toList();

        return new AivenSyncSnapshot(Objects.requireNonNull(account), snapshots);
    }

    public OrganizationSnapshot fetchOrganization(String token, OrganizationDetails organization) {

        var projects = Objects.requireNonNull(
                projectApiClient.getProjectsByOrganizationId(
                        token,
                        organization.getOrganizationId()))
                .getProjects();

        List<ProjectSnapshot> snapshots = Objects.requireNonNull(projects)
                .stream()
                .map(project -> fetchProject(token, project))
                .toList();

        return new OrganizationSnapshot(
                organization,
                snapshots);
    }

    public ProjectSnapshot fetchProject(String token, ProjectDetails project) {

        var services = Objects.requireNonNull(
                serviceApiClient.getServicesByProjectId(
                        token,
                        project.getProjectId(),
                        true))
                .getServices();

        return new ProjectSnapshot(
                project,
                List.copyOf(Objects.requireNonNull(services)));
    }

    public OrganizationSnapshot fetchOrganization(String token, String organizationId) {

        var response = Objects.requireNonNull(organizationApiClient.getOrganizationByToken(token));
        var organization = Objects.requireNonNull(
                response.getOrganizations())
                .stream()
                .filter(org -> organizationId.equals(org.getOrganizationId()))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException(
                        "Organization is not accessible: " + organizationId));

        return fetchOrganization(token, organization);
    }

    public ProjectSnapshot fetchProject(String token, String organizationId, String projectId) {

        var response = Objects.requireNonNull(
                projectApiClient.getProjectsByOrganizationId(
                        token,
                        organizationId));

        var project = Objects.requireNonNull(response.getProjects())
                .stream()
                .filter(item -> projectId.equals(item.getProjectId()))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException(
                        "Project is not accessible: " + projectId));

        return fetchProject(token, project);
    }
}