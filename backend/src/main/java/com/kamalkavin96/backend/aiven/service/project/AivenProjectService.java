package com.kamalkavin96.backend.aiven.service.project;

import com.kamalkavin96.backend.aiven.client.project.AivenProjectApiClient;

import com.kamalkavin96.backend.aiven.dto.api.project.request.AivenProjectCreateApiRequest;
import com.kamalkavin96.backend.aiven.dto.api.project.request.AivenProjectUpdateApiRequest;
import com.kamalkavin96.backend.aiven.dto.api.project.response.AivenProjectDetailsResponse;

import com.kamalkavin96.backend.aiven.dto.client.project.response.AivenProjectDto;

import com.kamalkavin96.backend.aiven.entity.credential.AivenCredentialEntity;
import com.kamalkavin96.backend.aiven.entity.project.AivenProjectEntity;

import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialService;
import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialPersistenceService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.function.Supplier;

@Slf4j
@Service
@RequiredArgsConstructor
public class AivenProjectService {

    private final AivenProjectApiClient projectApiClient;

    private final AivenProjectPersistenceService persistenceService;

    private final AivenCredentialService credentialService;

    private final AivenCredentialPersistenceService credentialPersistenceService;

    public List<AivenProjectDetailsResponse> getAllProjects() {

        return persistenceService.findAll()
                .stream()
                .map(AivenProjectDetailsResponse::from)
                .toList();
    }

    public List<AivenProjectDetailsResponse> getLocalProjects(
            String organizationId) {

        return persistenceService
                .findByOrganizationId(organizationId)
                .stream()
                .map(AivenProjectDetailsResponse::from)
                .toList();
    }

    public AivenProjectDetailsResponse getLocalProject(

            String organizationId,

            String projectId) {

        return AivenProjectDetailsResponse.from(
                persistenceService.findProject(
                        organizationId,
                        projectId));
    }

    public List<AivenProjectDetailsResponse> getProjects(

            Long credentialId,

            String organizationId) {

        return syncProjects(
                credentialId,
                organizationId);
    }

    public AivenProjectDetailsResponse getProject(

            Long credentialId,

            String organizationId,

            String projectId) {

        AivenCredentialEntity credential = credentialPersistenceService.findById(
                credentialId);

        String apiToken = credentialService.getApiToken(credential);

        AivenProjectDto response = projectApiClient.getProject(
                apiToken,
                organizationId,
                projectId);

        return saveProject(
                credential,
                organizationId,
                response,
                true);
    }

    public AivenProjectDetailsResponse createProject(

            Long credentialId,

            String organizationId,

            AivenProjectCreateApiRequest request) {

        AivenCredentialEntity credential = credentialPersistenceService.findById(
                credentialId);

        String apiToken = credentialService.getApiToken(credential);

        log.info(
                "Creating Aiven project {} under organization {}",
                request.projectId(),
                organizationId);

        AivenProjectDto response = projectApiClient.createProject(
                apiToken,
                organizationId,
                request.toClientRequest());

        return saveProject(
                credential,
                organizationId,
                response,
                false);
    }

    public AivenProjectDetailsResponse updateProject(

            Long credentialId,

            String organizationId,

            String projectId,

            AivenProjectUpdateApiRequest request) {

        validateUpdateRequest(request);

        AivenCredentialEntity credential = credentialPersistenceService.findById(
                credentialId);

        String apiToken = credentialService.getApiToken(credential);

        log.info(
                "Updating Aiven project {}",
                projectId);

        AivenProjectDto response = projectApiClient.updateProject(
                apiToken,
                organizationId,
                projectId,
                request.toClientRequest());

        AivenProjectEntity project = executePersistence(() -> persistenceService.saveUpdatedProject(
                credentialId,
                credential.getVersion(),
                organizationId,
                projectId,
                response));

        return AivenProjectDetailsResponse.from(project);
    }

    public void deleteProject(

            Long credentialId,

            String organizationId,

            String projectId,

            String confirmation) {

        if (!projectId.equals(confirmation)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Project deletion confirmation does not match");
        }

        AivenCredentialEntity credential = credentialPersistenceService.findById(
                credentialId);

        String apiToken = credentialService.getApiToken(credential);

        log.warn(
                "Deleting Aiven project {} under organization {}",
                projectId,
                organizationId);

        projectApiClient.deleteProject(
                apiToken,
                organizationId,
                projectId);

        executePersistence(() -> {

            persistenceService.deleteProject(
                    credentialId,
                    credential.getVersion(),
                    organizationId,
                    projectId);

            return null;
        });
    }

    public List<AivenProjectDetailsResponse> syncProjects(

            Long credentialId,

            String organizationId) {

        AivenCredentialEntity credential = credentialPersistenceService.findById(
                credentialId);

        String apiToken = credentialService.getApiToken(credential);

        List<AivenProjectDto> response = projectApiClient.getProjects(
                apiToken,
                organizationId);

        List<AivenProjectEntity> projects = executePersistence(() -> persistenceService.syncProjects(
                credentialId,
                credential.getVersion(),
                organizationId,
                response));

        log.info(
                "Synchronized {} Aiven projects under organization {}",
                projects.size(),
                organizationId);

        return projects.stream()
                .map(AivenProjectDetailsResponse::from)
                .toList();
    }

    private AivenProjectDetailsResponse saveProject(

            AivenCredentialEntity credential,

            String organizationId,

            AivenProjectDto response,

            boolean fullDetails) {

        AivenProjectEntity project = executePersistence(() -> persistenceService.saveProject(
                credential.getId(),
                credential.getVersion(),
                organizationId,
                response,
                fullDetails));

        return AivenProjectDetailsResponse.from(project);
    }

    private void validateUpdateRequest(
            AivenProjectUpdateApiRequest request) {

        if (request.isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "At least one project field must be supplied");
        }

        if (request.projectName() != null &&
                request.projectName().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Project name cannot be blank");
        }

        if (request.billingGroupId() != null &&
                request.billingGroupId().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Billing group ID cannot be blank");
        }

        if (request.parentId() != null &&
                request.parentId().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Parent ID cannot be blank");
        }
    }

    private <T> T executePersistence(
            Supplier<T> operation) {

        try {

            return operation.get();

        } catch (OptimisticLockingFailureException | DataIntegrityViolationException exception) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Project data conflicts with existing data. Refresh and synchronize before retrying.");
        }
    }
}