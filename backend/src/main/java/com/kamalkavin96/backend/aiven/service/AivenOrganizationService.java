package com.kamalkavin96.backend.aiven.service;

import com.kamalkavin96.backend.aiven.constant.AivenErrorCode;
import com.kamalkavin96.backend.aiven.dto.response.AivenOrganizationResponse;
import com.kamalkavin96.backend.aiven.entity.AivenOrganizationEntity;
import com.kamalkavin96.backend.aiven.exception.AivenException;
import com.kamalkavin96.backend.aiven.repository.AivenOrganizationRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AivenOrganizationService {
    private final AivenOrganizationRepository organizationRepository;

    public List<AivenOrganizationResponse> getAllOrganizations() {
        return organizationRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt")).stream()
                .map(this::toResponse)
                .toList();
    }

    public AivenOrganizationResponse getOrganization(String organizationId) {
        return organizationRepository
                .findByOrganizationId(organizationId)
                .map(this::toResponse)
                .orElseThrow(() -> new AivenException(AivenErrorCode.ORGANIZATION_NOT_FOUND));
    }

    public long countOrganizations() {
        return organizationRepository.count();
    }

    private AivenOrganizationResponse toResponse(AivenOrganizationEntity entity) {
        return new AivenOrganizationResponse(
                entity.getId(),
                entity.getOrganizationId(),
                entity.getOrganizationName(),
                entity.getAccountId(),
                entity.getTier(),
                entity.getCreateTime(),
                entity.getUpdateTime(),
                entity.getSyncedAt(),
                entity.getCreatedAt(),
                entity.getUpdatedAt());
    }
}
