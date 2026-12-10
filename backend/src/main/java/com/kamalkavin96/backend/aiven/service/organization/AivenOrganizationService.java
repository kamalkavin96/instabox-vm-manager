package com.kamalkavin96.backend.aiven.service.organization;

import com.kamalkavin96.backend.aiven.client.organization.AivenOrganizationApiClient;

import com.kamalkavin96.backend.aiven.dto.api.organization.request.AivenOrganizationRequest;
import com.kamalkavin96.backend.aiven.dto.api.organization.response.AivenOrganizationDetailsResponse;
import com.kamalkavin96.backend.aiven.dto.api.organization.response.AivenOrganizationAccessResponse;

import com.kamalkavin96.backend.aiven.dto.client.organization.response.AivenOrganizationDto;
import com.kamalkavin96.backend.aiven.dto.client.organization.response.AivenOrganizationListResponse;

import com.kamalkavin96.backend.aiven.entity.credential.AivenCredentialEntity;
import com.kamalkavin96.backend.aiven.entity.organization.AivenOrganizationEntity;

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
public class AivenOrganizationService {

        private final AivenOrganizationApiClient organizationApiClient;

        private final AivenOrganizationPersistenceService persistenceService;

        private final AivenCredentialService credentialService;

        private final AivenCredentialPersistenceService credentialPersistenceService;

        public List<AivenOrganizationDetailsResponse> getAllOrganizations() {

                return persistenceService.findAll()
                                .stream()
                                .map(AivenOrganizationDetailsResponse::from)
                                .toList();
        }

        public List<AivenOrganizationDetailsResponse> getOrganizations(
                        Long credentialId) {

                return syncOrganizations(credentialId);
        }

        public AivenOrganizationDetailsResponse getOrganization(

                        Long credentialId,

                        String organizationId) {

                AivenCredentialEntity credential = credentialPersistenceService.findById(credentialId);

                String apiToken = credentialService.getApiToken(credential);

                AivenOrganizationDto response = organizationApiClient.getOrganization(
                                apiToken,
                                organizationId);

                return saveOrganization(credential, response);
        }

        public AivenOrganizationDetailsResponse createOrganization(

                        Long credentialId,

                        AivenOrganizationRequest request) {

                validateCreateRequest(request);

                AivenCredentialEntity credential = credentialPersistenceService.findById(credentialId);

                String apiToken = credentialService.getApiToken(credential);

                log.info(
                                "Creating Aiven organization using credential {}",
                                credentialId);

                AivenOrganizationDto response = organizationApiClient.createOrganization(
                                apiToken,
                                request.toCreateRequest());

                return saveOrganization(credential, response);
        }

        public AivenOrganizationDetailsResponse updateOrganization(

                        Long credentialId,

                        String organizationId,

                        AivenOrganizationRequest request) {

                validateUpdateRequest(request);

                AivenCredentialEntity credential = credentialPersistenceService.findById(credentialId);

                String apiToken = credentialService.getApiToken(credential);

                log.info(
                                "Updating Aiven organization {}",
                                organizationId);

                AivenOrganizationDto response = organizationApiClient.updateOrganization(
                                apiToken,
                                organizationId,
                                request.toUpdateRequest());

                return saveOrganization(credential, response);
        }

        public List<AivenOrganizationDetailsResponse> syncOrganizations(
                        Long credentialId) {

                AivenCredentialEntity credential = credentialPersistenceService.findById(credentialId);

                String apiToken = credentialService.getApiToken(credential);

                AivenOrganizationListResponse response = organizationApiClient.getOrganizations(apiToken);

                List<AivenOrganizationEntity> organizations = executePersistence(
                                () -> persistenceService.syncOrganizations(
                                                credentialId,
                                                credential.getVersion(),
                                                response.organizations()));

                log.info(
                                "Successfully synchronized {} Aiven organizations for credential {}",
                                organizations.size(),
                                credentialId);

                return organizations.stream()
                                .map(AivenOrganizationDetailsResponse::from)
                                .toList();
        }

        private AivenOrganizationDetailsResponse saveOrganization(

                        AivenCredentialEntity credential,

                        AivenOrganizationDto response) {

                AivenOrganizationEntity organization = executePersistence(() -> persistenceService.saveOrganization(
                                credential.getId(),
                                credential.getVersion(),
                                response));

                return AivenOrganizationDetailsResponse.from(
                                organization);
        }

        private void validateCreateRequest(
                        AivenOrganizationRequest request) {

                if (request.organizationName() == null ||
                                request.organizationName().isBlank()) {

                        throw badRequest(
                                        "Organization name is required");
                }

                if (request.tier() == null ||
                                request.tier().isBlank()) {

                        throw badRequest(
                                        "Organization tier is required");
                }

                validateTier(request.tier());
        }

        private void validateUpdateRequest(
                        AivenOrganizationRequest request) {

                if (request.organizationName() == null &&
                                request.tier() == null) {

                        throw badRequest(
                                        "At least one organization field must be supplied");
                }

                if (request.organizationName() != null &&
                                request.organizationName().isBlank()) {

                        throw badRequest(
                                        "Organization name cannot be blank");
                }

                if (request.primaryBillingGroupId() != null) {

                        throw badRequest(
                                        "Primary billing group cannot be updated using this endpoint");
                }

                if (request.tier() != null) {

                        validateTier(request.tier());
                }
        }

        private void validateTier(String tier) {

                if (!"personal".equals(tier) &&
                                !"business".equals(tier)) {

                        throw badRequest(
                                        "Organization tier must be personal or business");
                }
        }

        private ResponseStatusException badRequest(
                        String message) {

                return new ResponseStatusException(
                                HttpStatus.BAD_REQUEST,
                                message);
        }

        private <T> T executePersistence(
                        Supplier<T> operation) {

                try {

                        return operation.get();

                } catch (OptimisticLockingFailureException | DataIntegrityViolationException exception) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Organization data conflicts with existing data. Refresh and synchronize before retrying.");
                }
        }

        public List<AivenOrganizationAccessResponse> getOrganizationAccessDetails(String organizationId) {

                return persistenceService
                                .getOrganizationAccessDetails(
                                                organizationId);
        }
}