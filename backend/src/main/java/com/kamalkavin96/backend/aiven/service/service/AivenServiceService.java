package com.kamalkavin96.backend.aiven.service.service;

import com.kamalkavin96.backend.aiven.client.service.AivenServiceApiClient;

import com.kamalkavin96.backend.aiven.dto.api.service.request.AivenServiceLocalSettingsRequest;
import com.kamalkavin96.backend.aiven.dto.api.service.response.AivenServiceAccessResponse;
import com.kamalkavin96.backend.aiven.dto.api.service.response.AivenServiceDetailsResponse;

import com.kamalkavin96.backend.aiven.dto.client.service.request.AivenServiceCreateRequest;
import com.kamalkavin96.backend.aiven.dto.client.service.request.AivenServiceUpdateRequest;
import com.kamalkavin96.backend.aiven.dto.client.service.response.AivenServiceDto;

import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;

import com.kamalkavin96.backend.aiven.entity.credential.AivenCredentialEntity;

import com.kamalkavin96.backend.aiven.policy.service.AivenServicePlanPolicy;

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
import java.util.Objects;
import java.util.function.Supplier;

@Slf4j
@Service
@RequiredArgsConstructor
public class AivenServiceService {

    private final AivenServiceApiClient serviceApiClient;

    private final AivenServicePersistenceService persistenceService;

    private final AivenCredentialService credentialService;

    private final AivenCredentialPersistenceService credentialPersistenceService;

    private final AivenServicePlanPolicy planPolicy;

    /**
     * Retrieve locally stored services.
     */
    public List<AivenServiceDetailsResponse> getAllServices(
            String serviceType) {

        if (serviceType == null || serviceType.isBlank()) {

            return persistenceService.findAll()
                    .stream()
                    .map(AivenServiceDetailsResponse::from)
                    .toList();
        }

        return persistenceService
                .findByServiceType(serviceType.trim())
                .stream()
                .map(AivenServiceDetailsResponse::from)
                .toList();
    }

    /**
     * Retrieve a locally stored service by ID.
     */
    public AivenServiceDetailsResponse getLocalService(
            Long serviceId) {

        return AivenServiceDetailsResponse.from(
                persistenceService.findById(serviceId));
    }

    /**
     * Retrieve locally stored project services.
     */
    public List<AivenServiceDetailsResponse> getProjectServices(

            String organizationId,

            String projectId) {

        return persistenceService
                .findByProject(
                        organizationId,
                        projectId)
                .stream()
                .map(AivenServiceDetailsResponse::from)
                .toList();
    }

    /**
     * Retrieve locally stored organization services.
     */
    public List<AivenServiceDetailsResponse> getOrganizationServices(
            String organizationId) {

        return persistenceService
                .findByOrganizationId(organizationId)
                .stream()
                .map(AivenServiceDetailsResponse::from)
                .toList();
    }

    /**
     * Retrieve previously discovered credential services.
     */
    public List<AivenServiceDetailsResponse> getCredentialServices(
            Long credentialId) {

        credentialPersistenceService.findById(credentialId);

        return persistenceService
                .findByCredentialId(credentialId)
                .stream()
                .map(AivenServiceDetailsResponse::from)
                .toList();
    }

    /**
     * Retrieve service credential access details.
     */
    public List<AivenServiceAccessResponse> getServiceAccessDetails(
            Long serviceId) {

        return persistenceService
                .getServiceAccessDetails(serviceId);
    }

    /**
     * Fetch live service details and update local storage.
     */
    public AivenServiceDetailsResponse getService(

            Long credentialId,

            String organizationId,

            String projectId,

            String serviceName) {

        AivenCredentialEntity credential = prepareOperation(
                credentialId,
                organizationId,
                projectId);

        String apiToken = credentialService.getApiToken(credential);

        AivenServiceDto response = serviceApiClient.getService(
                apiToken,
                projectId,
                serviceName);

        return saveService(
                credential,
                organizationId,
                projectId,
                response,
                true);
    }

    /**
     * Synchronize all services under a project.
     */
    public List<AivenServiceDetailsResponse> syncServices(

            Long credentialId,

            String organizationId,

            String projectId) {

        AivenCredentialEntity credential = prepareOperation(
                credentialId,
                organizationId,
                projectId);

        String apiToken = credentialService.getApiToken(credential);

        List<AivenServiceDto> response = serviceApiClient.getServices(
                apiToken,
                projectId);

        List<AivenServiceDetailsResponse> result = executePersistence(() -> persistenceService.syncServices(
                credential.getId(),
                credential.getVersion(),
                organizationId,
                projectId,
                response)
                .stream()
                .map(AivenServiceDetailsResponse::from)
                .toList());

        log.info(
                "Synchronized {} Aiven services for project {} using credential {}",
                result.size(),
                projectId,
                credentialId);

        return result;
    }

    /**
     * Create a new Aiven service.
     */
    public AivenServiceDetailsResponse createService(

            Long credentialId,

            String organizationId,

            String projectId,

            AivenServiceCreateRequest request) {

        planPolicy.validateCreate(request);

        AivenCredentialEntity credential = prepareOperation(
                credentialId,
                organizationId,
                projectId);

        String apiToken = credentialService.getApiToken(credential);

        AivenServiceDto response = serviceApiClient.createService(
                apiToken,
                projectId,
                request);

        AivenServiceDetailsResponse result = saveService(
                credential,
                organizationId,
                projectId,
                response,
                false);

        log.info(
                "Created Aiven service {} in project {}",
                result.serviceName(),
                projectId);

        return result;
    }

    /**
     * Update service configuration.
     */
    public AivenServiceDetailsResponse updateService(

            Long credentialId,

            String organizationId,

            String projectId,

            String serviceName,

            AivenServiceUpdateRequest request) {

        planPolicy.validateUpdate(request);

        AivenCredentialEntity credential = prepareOperation(
                credentialId,
                organizationId,
                projectId);

        String apiToken = credentialService.getApiToken(credential);

        AivenServiceDto response = serviceApiClient.updateService(
                apiToken,
                projectId,
                serviceName,
                request);

        return saveService(
                credential,
                organizationId,
                projectId,
                response,
                false);
    }

    /**
     * Power on an Aiven service.
     */
    public AivenServiceDetailsResponse powerOnService(

            Long credentialId,

            String organizationId,

            String projectId,

            String serviceName) {

        AivenCredentialEntity credential = prepareOperation(
                credentialId,
                organizationId,
                projectId);

        String apiToken = credentialService.getApiToken(credential);

        AivenServiceDto current = serviceApiClient.getService(
                apiToken,
                projectId,
                serviceName);

        planPolicy.validatePlan(current.plan());

        AivenServiceDto response = serviceApiClient.powerOnService(
                apiToken,
                projectId,
                serviceName);

        return saveService(
                credential,
                organizationId,
                projectId,
                response,
                false);
    }

    /**
     * Power off an Aiven service.
     */
    public AivenServiceDetailsResponse powerOffService(

            Long credentialId,

            String organizationId,

            String projectId,

            String serviceName,

            String confirmation) {

        validateConfirmation(
                serviceName,
                confirmation);

        AivenCredentialEntity credential = prepareOperation(
                credentialId,
                organizationId,
                projectId);

        String apiToken = credentialService.getApiToken(credential);

        validateTerminationProtection(
                apiToken,
                projectId,
                serviceName);

        AivenServiceDto response = serviceApiClient.powerOffService(
                apiToken,
                projectId,
                serviceName);

        return saveService(
                credential,
                organizationId,
                projectId,
                response,
                false);
    }

    /**
     * Permanently delete an Aiven service.
     */
    public AivenMessageResponse deleteService(

            Long credentialId,

            String organizationId,

            String projectId,

            String serviceName,

            String confirmation) {

        validateConfirmation(
                serviceName,
                confirmation);

        AivenCredentialEntity credential = prepareOperation(
                credentialId,
                organizationId,
                projectId);

        String apiToken = credentialService.getApiToken(credential);

        validateTerminationProtection(
                apiToken,
                projectId,
                serviceName);

        AivenMessageResponse response = serviceApiClient.deleteService(
                apiToken,
                projectId,
                serviceName);

        executePersistence(() -> {

            persistenceService.deleteService(
                    credential.getId(),
                    credential.getVersion(),
                    organizationId,
                    projectId,
                    serviceName);

            return null;
        });

        log.info(
                "Deleted local Aiven service {} after successful remote deletion request in project {}",
                serviceName,
                projectId);

        return response;
    }

    /**
     * Update local Cloud Manager preferences.
     */
    public AivenServiceDetailsResponse updateLocalSettings(

            String organizationId,

            String projectId,

            String serviceName,

            AivenServiceLocalSettingsRequest request) {

        if (request == null || request.isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "At least one local setting is required");
        }

        return executePersistence(() -> AivenServiceDetailsResponse.from(
                persistenceService.updateLocalSettings(
                        organizationId,
                        projectId,
                        serviceName,
                        request.description(),
                        request.enabled())));
    }

    /**
     * Validate prerequisites before accessing Aiven.
     */
    private AivenCredentialEntity prepareOperation(

            Long credentialId,

            String organizationId,

            String projectId) {

        persistenceService.requireProject(
                organizationId,
                projectId);

        return credentialPersistenceService
                .findById(credentialId);
    }

    /**
     * Persist a remote service response.
     */
    private AivenServiceDetailsResponse saveService(

            AivenCredentialEntity credential,

            String organizationId,

            String projectId,

            AivenServiceDto response,

            boolean fullDetails) {

        return executePersistence(() -> AivenServiceDetailsResponse.from(
                persistenceService.saveService(
                        credential.getId(),
                        credential.getVersion(),
                        organizationId,
                        projectId,
                        response,
                        fullDetails)));
    }

    /**
     * Require explicit confirmation for destructive operations.
     */
    private void validateConfirmation(

            String serviceName,

            String confirmation) {

        if (!Objects.equals(serviceName, confirmation)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Confirmation must exactly match the service name");
        }
    }

    /**
     * Verify live termination protection.
     */
    private void validateTerminationProtection(

            String apiToken,

            String projectId,

            String serviceName) {

        AivenServiceDto service = serviceApiClient.getService(
                apiToken,
                projectId,
                serviceName);

        if (!Boolean.FALSE.equals(
                service.terminationProtection())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Termination protection must be explicitly disabled before this operation");
        }
    }

    /**
     * Handle concurrent persistence conflicts.
     */
    private <T> T executePersistence(
            Supplier<T> operation) {

        try {

            return operation.get();

        } catch (
                OptimisticLockingFailureException | DataIntegrityViolationException exception) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Local persistence conflict. The remote operation may have succeeded. Synchronize before retrying.",
                    exception);
        }
    }
}