package com.kamalkavin96.backend.instabox.services;

import java.util.List;

import org.jspecify.annotations.Nullable;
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
import com.kamalkavin96.backend.instabox.entity.InstaboxMachineEntity;
import com.kamalkavin96.backend.instabox.entity.InstaboxOrganizationEntity;
import com.kamalkavin96.backend.instabox.repository.InstaboxOrganizationRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class InstaboxOrganizationService {

    private final InstaboxPortService instaboxPortService;
    private final InstaboxOrganizationRepository instaboxOrganizationRepository;
    private final InstaboxMachinesApiClient instaboxMachinesApiClient;
    private final InstaboxAccountApiClient instaboxAccountApiClient;
    private final InstaboxMachineService instaboxMachineService;
    private final InstaboxSynchronizationGuard synchronizationGuard;

    private static final String ORG_ERETRIEVE_ERROR = "Unable to retrieve Instabox organization ID";
    private static final String ORG_EXIST = "Organization already exists";

    public InstaboxOrginizationResponse createOrginization(InstaboxOrganizationCreateRequest request) {

        InstaboxMeResponseDto me = instaboxAccountApiClient.getCurrentUser(request.getApiKey());
        if (me.orgId() == null || me.orgId().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, ORG_ERETRIEVE_ERROR);
        }
        if (instaboxOrganizationRepository.existsByOrganizationId(me.orgId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, ORG_EXIST);
        }
        InstaboxOrganizationEntity newOrganization = new InstaboxOrganizationEntity();
        newOrganization.setOrganizationId(me.orgId());
        newOrganization.setApiKey(request.getApiKey());
        newOrganization.setOrganizationName(request.getOrganizationName());
        InstaboxOrganizationEntity savedOrganization = instaboxOrganizationRepository.save(newOrganization);
        InstaboxMachinesListResponseDto machinesListResponse = instaboxMachinesApiClient
                .getOrganizationMachines(savedOrganization.getApiKey());
        instaboxMachineService.syncOrganizationMachines(
                machinesListResponse.machines(),
                savedOrganization.getApiKey());

        return toResponse(savedOrganization);

    }

    public List<InstaboxOrginizationResponse> getAllOrginizations() {
        return instaboxOrganizationRepository.findAll().stream().map(this::toResponse).toList();
    }

    public InstaboxOrginizationResponse getOrginizationByOrginizationId(String orginizationId) {
        InstaboxOrganizationEntity organization = instaboxOrganizationRepository
                .findByOrganizationId(orginizationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, orginizationId));

        return toResponse(organization);
    }

    public InstaboxOrginizationResponse updateOrginizationById(String organizationId,
            InstaboxOrganizationNameCreateRequest request) {

        InstaboxOrganizationEntity organization = findOrginizationById(organizationId);
        organization.setOrganizationName(request.getOrganizationName());
        InstaboxOrganizationEntity updated = instaboxOrganizationRepository.save(organization);
        return toResponse(updated);
    }

    @Transactional
    public void deleteOrginizationByOrginizationId(
            String organizationId) {

        synchronizationGuard.assertOrganizationMutable(
                organizationId);

        InstaboxOrganizationEntity organization = findOrginizationById(
                organizationId);

        List<InstaboxMachineEntity> machines = instaboxMachineService
                .findAllOrginizationById(
                        organizationId);

        for (InstaboxMachineEntity machine : machines) {

            instaboxPortService.deleteByMachineId(
                    machine.getMachineId());
        }

        instaboxMachineService.deleteByOrganizationId(
                organizationId);

        instaboxOrganizationRepository.delete(
                organization);
    }

    public List<InstaboxOrginizationResponse> syncAllOrganization() {

        List<InstaboxOrganizationEntity> organizations = instaboxOrganizationRepository.findAll();

        for (InstaboxOrganizationEntity organization : organizations) {

            InstaboxMachinesListResponseDto response = instaboxMachinesApiClient
                    .getOrganizationMachines(
                            organization.getApiKey());

            if (response == null
                    || response.machines() == null) {

                throw new ResponseStatusException(

                        HttpStatus.BAD_GATEWAY,

                        "Invalid provider machine response");
            }

            instaboxMachineService.syncOrganizationMachines(

                    response.machines(),

                    organization.getApiKey());
        }

        return instaboxOrganizationRepository

                .findAll()

                .stream()

                .map(this::toResponse)

                .toList();
    }

    // ###################################################
    // Helper Methods
    // ###################################################

    private InstaboxOrginizationResponse toResponse(InstaboxOrganizationEntity org) {
        return InstaboxOrginizationResponse.builder()
                .id(org.getId())
                .organizationId(org.getOrganizationId())
                .organizationName(org.getOrganizationName())
                .machineCount(instaboxOrganizationRepository.countByOrganizationId(org.getOrganizationId()))
                .createdAt(org.getCreatedAt())
                .updatedAt(org.getUpdatedAt())
                .build();
    }

    public InstaboxOrganizationEntity findOrginizationById(String organizationId) {
        return instaboxOrganizationRepository
                .findByOrganizationId(organizationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Organization not found: " + organizationId));
    }

}
