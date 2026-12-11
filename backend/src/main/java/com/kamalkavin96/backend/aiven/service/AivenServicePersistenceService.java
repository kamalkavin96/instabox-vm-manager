package com.kamalkavin96.backend.aiven.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.Assert;

import com.kamalkavin96.backend.aiven.constant.AivenServiceType;

import com.kamalkavin96.backend.aiven.entity.*;
import com.kamalkavin96.backend.aiven.repository.*;
import com.kamalkavin96.backend.aiven.mapper.*;

import com.kamalkavin96.backend.aiven.dto.client.response.AivenServiceListResponse.ServiceDetails;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(propagation = Propagation.MANDATORY)
public class AivenServicePersistenceService {

    // =========================================================
    // REPOSITORIES
    // =========================================================

    private final AivenServiceRepository serviceRepository;

    private final AivenPostgreSqlServiceRepository postgreSqlRepository;

    private final AivenMySqlServiceRepository mySqlRepository;

    private final AivenKafkaServiceRepository kafkaRepository;

    private final AivenOpenSearchServiceRepository openSearchRepository;

    private final AivenValkeyServiceRepository valkeyRepository;

    // =========================================================
    // MAPPERS
    // =========================================================

    private final AivenServiceMapper serviceMapper;

    private final AivenPostgreSqlServiceMapper postgreSqlMapper;

    private final AivenMySqlServiceMapper mySqlMapper;

    private final AivenKafkaServiceMapper kafkaMapper;

    private final AivenOpenSearchServiceMapper openSearchMapper;

    private final AivenValkeyServiceMapper valkeyMapper;

    // =========================================================
    // SAVE ALL SERVICES
    // =========================================================

    public void saveServices(
            String organizationId,
            String projectId,
            List<ServiceDetails> services) {

        Assert.hasText(organizationId, "Organization ID is required");

        Assert.hasText(projectId, "Project ID is required");

        Assert.notNull(services, "Service list is required");

        for (ServiceDetails dto : services) {

            saveService(
                    organizationId,
                    projectId,
                    dto);
        }

        log.debug(
                "Persisted {} services for project: {}",
                services.size(),
                projectId);
    }

    // =========================================================
    // SAVE INDIVIDUAL SERVICE
    // =========================================================

    public void saveService(
            String organizationId,
            String projectId,
            ServiceDetails dto) {

        Assert.hasText(organizationId, "Organization ID is required");

        Assert.hasText(projectId, "Project ID is required");

        Assert.notNull(dto, "Service details are required");

        Assert.hasText(
                dto.getServiceName(),
                "Service name is required");

        Assert.hasText(
                dto.getServiceType(),
                "Service type is required");

        saveCommonService(
                organizationId,
                projectId,
                dto);

        saveSpecificService(
                organizationId,
                projectId,
                dto);
    }

    // =========================================================
    // COMMON SERVICE
    // =========================================================

    private void saveCommonService(
            String organizationId,
            String projectId,
            ServiceDetails dto) {

        AivenServiceEntity entity = serviceRepository
                .findByProjectIdAndServiceName(
                        projectId,
                        dto.getServiceName())
                .orElseGet(AivenServiceEntity::new);

        serviceMapper.update(
                entity,
                organizationId,
                projectId,
                dto);

        serviceRepository.save(entity);
    }

    // =========================================================
    // SERVICE TYPE ROUTING
    // =========================================================

    private void saveSpecificService(
            String organizationId,
            String projectId,
            ServiceDetails dto) {

        String serviceType = AivenServiceType.normalize(
                dto.getServiceType());

        switch (serviceType) {

            case AivenServiceType.POSTGRESQL ->
                savePostgreSql(
                        organizationId,
                        projectId,
                        dto);

            case AivenServiceType.MYSQL ->
                saveMySql(
                        organizationId,
                        projectId,
                        dto);

            case AivenServiceType.KAFKA ->
                saveKafka(
                        organizationId,
                        projectId,
                        dto);

            case AivenServiceType.OPENSEARCH ->
                saveOpenSearch(
                        organizationId,
                        projectId,
                        dto);

            case AivenServiceType.VALKEY,
                    AivenServiceType.REDIS ->
                saveValkey(
                        organizationId,
                        projectId,
                        dto);

            default -> log.debug(
                    "Unsupported service type: {}. "
                            + "Common service information retained.",
                    serviceType);
        }
    }

    // =========================================================
    // POSTGRESQL
    // =========================================================

    private void savePostgreSql(
            String organizationId,
            String projectId,
            ServiceDetails dto) {

        AivenPostgreSqlServiceEntity entity = postgreSqlRepository
                .findByProjectIdAndServiceName(
                        projectId,
                        dto.getServiceName())
                .orElseGet(
                        AivenPostgreSqlServiceEntity::new);

        postgreSqlMapper.update(
                entity,
                organizationId,
                projectId,
                dto);

        postgreSqlRepository.save(entity);
    }

    // =========================================================
    // MYSQL
    // =========================================================

    private void saveMySql(
            String organizationId,
            String projectId,
            ServiceDetails dto) {

        AivenMySqlServiceEntity entity = mySqlRepository
                .findByProjectIdAndServiceName(
                        projectId,
                        dto.getServiceName())
                .orElseGet(
                        AivenMySqlServiceEntity::new);

        mySqlMapper.update(
                entity,
                organizationId,
                projectId,
                dto);

        mySqlRepository.save(entity);
    }

    // =========================================================
    // KAFKA
    // =========================================================

    private void saveKafka(
            String organizationId,
            String projectId,
            ServiceDetails dto) {

        AivenKafkaServiceEntity entity = kafkaRepository
                .findByProjectIdAndServiceName(
                        projectId,
                        dto.getServiceName())
                .orElseGet(
                        AivenKafkaServiceEntity::new);

        kafkaMapper.update(
                entity,
                organizationId,
                projectId,
                dto);

        kafkaRepository.save(entity);
    }

    // =========================================================
    // OPENSEARCH
    // =========================================================

    private void saveOpenSearch(
            String organizationId,
            String projectId,
            ServiceDetails dto) {

        AivenOpenSearchServiceEntity entity = openSearchRepository
                .findByProjectIdAndServiceName(
                        projectId,
                        dto.getServiceName())
                .orElseGet(
                        AivenOpenSearchServiceEntity::new);

        openSearchMapper.update(
                entity,
                organizationId,
                projectId,
                dto);

        openSearchRepository.save(entity);
    }

    // =========================================================
    // VALKEY
    // =========================================================

    private void saveValkey(
            String organizationId,
            String projectId,
            ServiceDetails dto) {

        AivenValkeyServiceEntity entity = valkeyRepository
                .findByProjectIdAndServiceName(
                        projectId,
                        dto.getServiceName())
                .orElseGet(
                        AivenValkeyServiceEntity::new);

        valkeyMapper.update(
                entity,
                organizationId,
                projectId,
                dto);

        valkeyRepository.save(entity);
    }
}