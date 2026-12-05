package com.kamalkavin96.backend.instabox.services;

import java.util.List;

import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.instabox.dto.request.orginization.InstaboxOrganizationCreateRequest;
import com.kamalkavin96.backend.instabox.dto.request.orginization.InstaboxOrganizationNameCreateRequest;
import com.kamalkavin96.backend.instabox.dto.response.orginization.InstaboxOrginizationResponse;
import com.kamalkavin96.backend.instabox.entity.InstaboxOrganizationEntity;
import com.kamalkavin96.backend.instabox.repository.InstaboxOrganizationRepository;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class InstaboxOrganizationService {

    private final InstaboxOrganizationRepository instaboxOrganizationRepository;

    private final InstaboxMachineService instaboxMachineService;

    public InstaboxOrginizationResponse createOrginization(InstaboxOrganizationCreateRequest request) {
        throw new UnsupportedOperationException("Unimplemented method 'create'");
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
    public void deleteOrginizationByOrginizationId(String organizationId) {

        InstaboxOrganizationEntity organization = findOrginizationById(organizationId);
        instaboxMachineService.deleteByOrganizationId(organization.getOrganizationId());
        instaboxOrganizationRepository.delete(organization);
    }

    public @Nullable Object syncMachines(Long id, String apiKey) {
        throw new UnsupportedOperationException("Unimplemented method 'syncMachines'");
    }

    // ###################################################
    // Helper Methods
    // ###################################################

    private InstaboxOrginizationResponse toResponse(InstaboxOrganizationEntity org) {
        return InstaboxOrginizationResponse.builder()
                .id(org.getId())
                .organizationId(org.getOrganizationId())
                .organizationName(org.getOrganizationName())
                .machineCount(0L)
                .createdAt(org.getCreatedAt())
                .updatedAt(org.getUpdatedAt())
                .build();
    }

    public  InstaboxOrganizationEntity findOrginizationById(String organizationId) {
        return instaboxOrganizationRepository
                .findByOrganizationId(organizationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Organization not found: " + organizationId));
    }

}
