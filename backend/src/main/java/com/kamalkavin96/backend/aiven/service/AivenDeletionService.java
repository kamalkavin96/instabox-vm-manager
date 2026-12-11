package com.kamalkavin96.backend.aiven.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.aiven.repository.*;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class AivenDeletionService {

    private final AivenAccountRepository accountRepository;
    private final AivenAccountOrganizationRepository accountOrganizationRepository;
    private final AivenOrganizationRepository organizationRepository;
    private final AivenProjectRepository projectRepository;
    private final AivenServiceRepository serviceRepository;
    private final AivenPostgreSqlServiceRepository postgreSqlRepository;
    private final AivenMySqlServiceRepository mySqlRepository;
    private final AivenKafkaServiceRepository kafkaRepository;
    private final AivenOpenSearchServiceRepository openSearchRepository;
    private final AivenValkeyServiceRepository valkeyRepository;

    // =========================================================
    // DELETE ACCOUNT
    // =========================================================

    @Transactional
    public void deleteAccount(String userId) {

        log.info("Deleting Aiven account: {}", userId);

        List<String> organizationIds = accountOrganizationRepository
                .findAllByUserId(userId)
                .stream()
                .map(access -> access.getOrganizationId())
                .distinct()
                .toList();

        accountOrganizationRepository.deleteByUserId(userId);
        accountOrganizationRepository.flush();

        for (String organizationId : organizationIds) {

            boolean hasOtherAccounts = accountOrganizationRepository
                    .existsByOrganizationId(organizationId);

            if (!hasOtherAccounts) {

                deleteOrganizationData(organizationId);

            } else {

                log.info(
                        "Retaining shared organization: {}",
                        organizationId);
            }
        }

        accountRepository.deleteByUserId(userId);

        log.info("Aiven account deleted: {}", userId);
    }

    // =========================================================
    // DELETE ORGANIZATION
    // =========================================================

    @Transactional
    public void deleteOrganization(String organizationId) {

        log.info(
                "Deleting Aiven organization: {}",
                organizationId);

        deleteOrganizationData(organizationId);

        log.info(
                "Aiven organization deleted: {}",
                organizationId);
    }

    // =========================================================
    // DELETE PROJECT
    // =========================================================

    @Transactional
    public void deleteProject(String projectId) {

        log.info("Deleting Aiven project: {}", projectId);

        deleteServicesByProjectId(projectId);

        projectRepository.deleteByProjectId(projectId);

        log.info("Aiven project deleted: {}", projectId);
    }

    // =========================================================
    // DELETE INDIVIDUAL SERVICE
    // =========================================================

    @Transactional
    public void deleteService(
            String projectId,
            String serviceName) {

        for (AivenBaseServiceRepository<?> repository : serviceRepositories()) {

            repository.deleteByProjectIdAndServiceName(
                    projectId,
                    serviceName);
        }

        log.info(
                "Deleted service: {}/{}",
                projectId,
                serviceName);
    }

    // =========================================================
    // INTERNAL ORGANIZATION DELETION
    // =========================================================

    private void deleteOrganizationData(String organizationId) {

        deleteServicesByOrganizationId(organizationId);

        projectRepository.deleteByOrganizationId(organizationId);

        accountOrganizationRepository
                .deleteByOrganizationId(organizationId);

        organizationRepository
                .deleteByOrganizationId(organizationId);
    }

    // =========================================================
    // INTERNAL SERVICE DELETION
    // =========================================================

    private void deleteServicesByProjectId(String projectId) {

        for (AivenBaseServiceRepository<?> repository : serviceRepositories()) {

            repository.deleteByProjectId(projectId);
        }
    }

    private void deleteServicesByOrganizationId(
            String organizationId) {

        for (AivenBaseServiceRepository<?> repository : serviceRepositories()) {

            repository.deleteByOrganizationId(organizationId);
        }
    }

    // =========================================================
    // SERVICE REPOSITORIES
    // =========================================================

    private List<AivenBaseServiceRepository<?>> serviceRepositories() {

        return List.of(
                postgreSqlRepository,
                mySqlRepository,
                kafkaRepository,
                openSearchRepository,
                valkeyRepository,
                serviceRepository);
    }
}