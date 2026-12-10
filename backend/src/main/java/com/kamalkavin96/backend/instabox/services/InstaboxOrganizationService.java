package com.kamalkavin96.backend.instabox.services;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.instabox.client.InstaboxAccountApiClient;
import com.kamalkavin96.backend.instabox.client.InstaboxMachinesApiClient;
import com.kamalkavin96.backend.instabox.dto.client.response.accounts.InstaboxMeResponseDto;
import com.kamalkavin96.backend.instabox.dto.client.response.machines.InstaboxMachinesListResponseDto;
import com.kamalkavin96.backend.instabox.dto.client.response.machines.InstaboxMachinesListResponseDto.Machine;
import com.kamalkavin96.backend.instabox.dto.request.orginization.InstaboxOrganizationCreateRequest;
import com.kamalkavin96.backend.instabox.dto.request.orginization.InstaboxOrganizationNameCreateRequest;
import com.kamalkavin96.backend.instabox.dto.response.orginization.InstaboxOrginizationResponse;
import com.kamalkavin96.backend.instabox.entity.InstaboxOrganizationEntity;
import com.kamalkavin96.backend.instabox.repository.InstaboxOrganizationRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Service responsible for managing Instabox organizations.
 *
 * Responsibilities:
 * - Register organizations using Instabox API keys.
 * - Retrieve and update organization details.
 * - Delete organizations along with associated machines and ports.
 * - Synchronize remote machines and ports with the local database.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class InstaboxOrganizationService {

        private final InstaboxOrganizationRepository instaboxOrganizationRepository;
        private final InstaboxMachinesApiClient instaboxMachinesApiClient;
        private final InstaboxAccountApiClient instaboxAccountApiClient;
        private final InstaboxMachineService instaboxMachineService;

        private static final String ORG_ERETRIEVE_ERROR = "Unable to retrieve Instabox organization ID";

        private static final String ORG_EXIST = "Organization already exists";

        private static final String ORG_NOT_FOUND = "Organization not found: %s";

        private static final String INVALID_MACHINE_LIST = "Invalid remote machine list";

        private static final String REPEATED_CURSOR = "Repeated machine pagination cursor";

        // ###################################################
        // Create Organization
        // ###################################################

        /**
         * Registers a new Instabox organization using its API key.
         *
         * Retrieves organization details from Instabox, validates
         * duplicate registration, saves the organization and
         * synchronizes its initial machine records.
         *
         * @param request organization creation request
         * @return registered organization details
         */
        @Transactional
        public InstaboxOrginizationResponse createOrginization(
                        InstaboxOrganizationCreateRequest request) {

                InstaboxMeResponseDto me = instaboxAccountApiClient.getCurrentUser(
                                request.getApiKey());

                if (me == null || me.orgId() == null || me.orgId().isBlank()) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_GATEWAY,
                                        ORG_ERETRIEVE_ERROR);
                }

                if (instaboxOrganizationRepository
                                .existsByOrganizationId(me.orgId())) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        ORG_EXIST);
                }

                InstaboxMachinesListResponseDto machinesListResponse = instaboxMachinesApiClient
                                .getOrganizationMachines(
                                                request.getApiKey());

                if (machinesListResponse == null
                                || machinesListResponse.machines() == null) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_GATEWAY,
                                        INVALID_MACHINE_LIST);
                }

                InstaboxOrganizationEntity newOrganization = new InstaboxOrganizationEntity();

                newOrganization.setOrganizationId(me.orgId());
                newOrganization.setApiKey(request.getApiKey());
                newOrganization.setOrganizationName(
                                request.getOrganizationName());

                InstaboxOrganizationEntity savedOrganization = instaboxOrganizationRepository.save(newOrganization);

                instaboxMachineService.syncOrganizationMachines(
                                machinesListResponse.machines());

                instaboxMachineService.provisionOrganizationMachines(
                                savedOrganization.getOrganizationId());

                log.info(
                                "Organization registered successfully: {}",
                                savedOrganization.getOrganizationId());

                return toResponse(savedOrganization);
        }

        // ###################################################
        // Retrieve Organizations
        // ###################################################

        /**
         * Retrieves all registered organizations from the database.
         *
         * @return list of organization response DTOs
         */
        public List<InstaboxOrginizationResponse> getAllOrginizations() {

                return instaboxOrganizationRepository.findAll()
                                .stream()
                                .map(this::toResponse)
                                .toList();
        }

        /**
         * Retrieves a registered organization using its Instabox ID.
         *
         * @param orginizationId Instabox organization ID
         * @return organization response DTO
         */
        public InstaboxOrginizationResponse getOrginizationByOrginizationId(
                        String orginizationId) {

                return toResponse(
                                findOrginizationById(orginizationId));
        }

        // ###################################################
        // Update Organization
        // ###################################################

        /**
         * Updates the locally configured organization name.
         *
         * @param organizationId Instabox organization ID
         * @param request        organization update request
         * @return updated organization response DTO
         */
        @Transactional
        public InstaboxOrginizationResponse updateOrginizationById(
                        String organizationId,
                        InstaboxOrganizationNameCreateRequest request) {

                InstaboxOrganizationEntity organization = findOrginizationById(organizationId);

                organization.setOrganizationName(
                                request.getOrganizationName());

                InstaboxOrganizationEntity updated = instaboxOrganizationRepository.save(organization);

                log.info(
                                "Organization updated successfully: {}",
                                organizationId);

                return toResponse(updated);
        }

        // ###################################################
        // Delete Organization
        // ###################################################

        /**
         * Deletes an organization and all associated local records.
         *
         * Deletion order:
         * 1. Associated machine ports.
         * 2. Associated machines.
         * 3. Organization.
         *
         * All operations participate in the same database transaction.
         * This operation does not delete remote Instabox resources.
         *
         * @param organizationId Instabox organization ID
         */
        @Transactional
        public void deleteOrginizationByOrginizationId(
                        String organizationId) {

                InstaboxOrganizationEntity organization = findOrginizationById(organizationId);

                instaboxMachineService.deleteByOrganizationId(
                                organization.getOrganizationId());

                instaboxOrganizationRepository.delete(organization);

                log.info(
                                "Organization and associated records deleted: {}",
                                organizationId);
        }

        // ###################################################
        // Synchronize Organizations
        // ###################################################

        /**
         * Synchronizes all registered organizations.
         *
         * For every organization:
         * - Fetch all remote machines.
         * - Insert or update machine records.
         * - Fetch and synchronize ports for every machine.
         * - Delete local ports that no longer exist remotely.
         *
         * @return complete updated organization list
         */
        // @Transactional
        // public List<InstaboxOrginizationResponse> syncAllOrganizations() {

        // List<InstaboxOrganizationEntity> organizations =
        // instaboxOrganizationRepository.findAll();

        // log.info(
        // "Starting synchronization for {} organizations",
        // organizations.size());

        // organizations.parallelStream().forEach(this::syncOrganizationInternal);

        // log.info("All organizations synchronized successfully");

        // return getAllOrginizations();
        // }

        public List<InstaboxOrginizationResponse> syncAllOrganizations() {

                long totalStart = System.nanoTime();

                List<InstaboxOrganizationEntity> organizations = instaboxOrganizationRepository.findAll();

                log.info(
                                "Loaded {} organizations in {} ms",
                                organizations.size(),
                                elapsedMillis(totalStart));

                long syncStart = System.nanoTime();

                try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {

                        var tasks = organizations.stream()
                                        .map(organization -> CompletableFuture.runAsync(() -> {

                                                long start = System.nanoTime();

                                                try {

                                                        syncOrganizationInternal(organization);

                                                } finally {

                                                        log.info(
                                                                        "Organization {} sync took {} ms",
                                                                        organization.getOrganizationId(),
                                                                        elapsedMillis(start));
                                                }

                                        }, executor))
                                        .toArray(CompletableFuture[]::new);

                        CompletableFuture.allOf(tasks).join();
                }

                log.info(
                                "Parallel synchronization completed in {} ms",
                                elapsedMillis(syncStart));

                long fetchStart = System.nanoTime();

                var response = getAllOrginizations();

                log.info(
                                "Final database retrieval took {} ms",
                                elapsedMillis(fetchStart));

                log.info(
                                "Total synchronization took {} ms",
                                elapsedMillis(totalStart));

                return response;
        }

        private long elapsedMillis(long start) {

                return (System.nanoTime() - start) / 1_000_000;
        }

        /**
         * Synchronizes one registered organization and its resources.
         *
         * @param organizationId Instabox organization ID
         * @return updated organization response DTO
         */
        @Transactional
        public InstaboxOrginizationResponse syncOrganization(
                        String organizationId) {

                InstaboxOrganizationEntity organization = findOrginizationById(organizationId);

                syncOrganizationInternal(organization);

                return toResponse(organization);
        }

        // ###################################################
        // Helper Methods
        // ###################################################

        /**
         * Performs organization synchronization with pagination.
         *
         * Retrieves all machine pages before synchronizing the
         * machine and port records.
         *
         * @param organization registered organization entity
         */
        private void syncOrganizationInternal(
                        InstaboxOrganizationEntity organization) {

                String organizationId = organization.getOrganizationId();
                String apiKey = organization.getApiKey();

                log.info(
                                "Starting organization synchronization: {}",
                                organizationId);

                List<Machine> machines = new ArrayList<>();
                Set<String> cursors = new HashSet<>();

                String cursor = null;

                do {

                        InstaboxMachinesListResponseDto page = instaboxMachinesApiClient.getOrganizationMachines(
                                        apiKey,
                                        cursor);

                        if (page == null || page.machines() == null) {

                                throw new ResponseStatusException(
                                                HttpStatus.BAD_GATEWAY,
                                                INVALID_MACHINE_LIST);
                        }

                        machines.addAll(page.machines());

                        cursor = page.nextCursor();

                        // Prevent infinite pagination loops.
                        if (cursor != null
                                        && !cursor.isBlank()
                                        && !cursors.add(cursor)) {

                                throw new ResponseStatusException(
                                                HttpStatus.BAD_GATEWAY,
                                                REPEATED_CURSOR);
                        }

                } while (cursor != null && !cursor.isBlank());

                machines.forEach(machine -> instaboxMachineService.syncMachine(
                                machine,
                                organizationId,
                                apiKey));

                log.info(
                                "Organization synchronized: {}, machines processed: {}",
                                organizationId,
                                machines.size());
        }

        /**
         * Finds an organization or throws HTTP 404.
         *
         * @param organizationId Instabox organization ID
         * @return organization entity
         */
        public InstaboxOrganizationEntity findOrginizationById(
                        String organizationId) {

                return instaboxOrganizationRepository
                                .findByOrganizationId(organizationId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                ORG_NOT_FOUND.formatted(organizationId)));
        }

        /**
         * Converts an organization entity into its response DTO.
         *
         * Includes the current machine count from the database.
         * The organization API key is not exposed in the response.
         *
         * @param org organization entity
         * @return organization response DTO
         */
        private InstaboxOrginizationResponse toResponse(
                        InstaboxOrganizationEntity org) {

                return InstaboxOrginizationResponse.builder()
                                .id(org.getId())
                                .organizationId(org.getOrganizationId())
                                .organizationName(org.getOrganizationName())
                                .machineCount(
                                                instaboxMachineService.countByOrganizationId(
                                                                org.getOrganizationId()))
                                .createdAt(org.getCreatedAt())
                                .updatedAt(org.getUpdatedAt())
                                .build();
        }
}