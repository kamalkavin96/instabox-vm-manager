package com.kamalkavin96.backend.aiven.service;

import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.aiven.constant.AivenErrorCode;
import com.kamalkavin96.backend.aiven.dto.response.AivenServiceResponse;
import com.kamalkavin96.backend.aiven.entity.AivenServiceEntity;
import com.kamalkavin96.backend.aiven.exception.AivenException;
import com.kamalkavin96.backend.aiven.repository.AivenServiceRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AivenServiceQueryService {

    private final AivenServiceRepository serviceRepository;


    public List<AivenServiceResponse> getAllServices() {

        return serviceRepository
                .findAll(Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream()
                .map(this::toResponse)
                .toList();
    }


    public AivenServiceResponse getService(
            String projectId,
            String serviceName) {

        return serviceRepository
                .findByProjectIdAndServiceName(
                        projectId,
                        serviceName)
                .map(this::toResponse)
                .orElseThrow(() -> new AivenException(
                        AivenErrorCode.SERVICE_NOT_FOUND));
    }


    public List<AivenServiceResponse> getServicesByProject(
            String projectId) {

        return serviceRepository
                .findAllByProjectId(projectId)
                .stream()
                .map(this::toResponse)
                .toList();
    }


    public List<AivenServiceResponse> getServicesByOrganization(
            String organizationId) {

        return serviceRepository
                .findAllByOrganizationId(organizationId)
                .stream()
                .map(this::toResponse)
                .toList();
    }


    public long countServices() {

        return serviceRepository.count();
    }


    private AivenServiceResponse toResponse(
            AivenServiceEntity entity) {

        return new AivenServiceResponse(

                entity.getId(),

                entity.getOrganizationId(),
                entity.getProjectId(),

                entity.getServiceName(),
                entity.getServiceType(),
                entity.getServiceTypeDescription(),
                entity.getServiceVersion(),

                entity.getState(),
                entity.getPlan(),
                entity.getCloudName(),
                entity.getCloudDescription(),

                entity.getPlanPriceUsd(),

                entity.getNodeCount(),
                entity.getNodeCpuCount(),
                entity.getNodeMemoryMb(),
                entity.getDiskSpaceMb(),

                entity.getHost(),
                entity.getPort(),

                entity.getTerminationProtection(),
                entity.getEnhancedLogging(),

                entity.getMaintenanceDay(),
                entity.getMaintenanceTime(),
                entity.getMaintenanceEnabled(),

                entity.getCreateTime(),
                entity.getUpdateTime(),
                entity.getFirstUseTime(),
                entity.getSyncedAt(),
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }
}