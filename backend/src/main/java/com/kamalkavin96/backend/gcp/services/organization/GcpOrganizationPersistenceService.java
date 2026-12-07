package com.kamalkavin96.backend.gcp.services.organization;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.gcp.entity.organization.GcpAccountEntity;
import com.kamalkavin96.backend.gcp.entity.organization.GcpOrganizationEntity;
import com.kamalkavin96.backend.gcp.repository.organization.GcpAccountRepository;
import com.kamalkavin96.backend.gcp.repository.organization.GcpOrganizationRepository;
import com.kamalkavin96.backend.gcp.repository.project.GcpProjectRepository;

import lombok.RequiredArgsConstructor;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
@RequiredArgsConstructor
public class GcpOrganizationPersistenceService {

        private final GcpAccountRepository accountRepository;

        private final GcpOrganizationRepository organizationRepository;

        private final ObjectMapper objectMapper;

        private final GcpProjectRepository projectRepository;

        @Transactional
        public GcpAccountEntity register(
                        GcpAccountEntity account,
                        List<JsonNode> organizations) {

                GcpAccountEntity saved = accountRepository.saveAndFlush(account);

                organizations.forEach(node -> upsert(saved.getId(), node));

                saved.setOrganizationCount(
                                Math.toIntExact(
                                                organizationRepository.countByAccountId(
                                                                saved.getId())));

                return accountRepository.save(saved);
        }

        @Transactional
        public int synchronize(
                        Long accountId,
                        Long expectedVersion,
                        List<JsonNode> organizations) {

                GcpAccountEntity account = lockAccount(accountId);

                if (!Objects.equals(
                                expectedVersion,
                                account.getVersion())) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "GCP account changed during synchronization");
                }

                organizations.forEach(node -> upsert(accountId, node));

                account.setOrganizationCount(
                                Math.toIntExact(
                                                organizationRepository.countByAccountId(accountId)));

                account.setCredentialsVerified(true);
                account.setVerifiedAt(now());
                account.setSyncedAt(now());
                account.setUpdatedAt(now());

                accountRepository.save(account);

                return organizations.size();
        }

        @Transactional
        public GcpAccountEntity updateCredentials(
                        GcpAccountEntity replacement,
                        Long expectedVersion,
                        List<JsonNode> organizations) {

                GcpAccountEntity account = lockAccount(replacement.getId());

                if (!Objects.equals(
                                expectedVersion,
                                account.getVersion())) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "GCP account was modified");
                }

                account.setAccountName(replacement.getAccountName());
                account.setEncryptedCredentials(
                                replacement.getEncryptedCredentials());
                account.setPrivateKeyId(replacement.getPrivateKeyId());
                account.setCredentialsVerified(true);
                account.setVerifiedAt(now());
                account.setUpdatedAt(now());
                account.setSyncedAt(now());

                organizations.forEach(node -> upsert(account.getId(), node));

                account.setOrganizationCount(
                                Math.toIntExact(
                                                organizationRepository.countByAccountId(
                                                                account.getId())));

                return accountRepository.saveAndFlush(account);
        }

        @Transactional
        public GcpOrganizationEntity synchronizeOrganization(
                        Long accountId,
                        Long expectedVersion,
                        JsonNode organization) {

                GcpAccountEntity account = lockAccount(accountId);

                if (!Objects.equals(
                                expectedVersion,
                                account.getVersion())) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "GCP account changed during synchronization");
                }

                GcpOrganizationEntity saved = upsert(accountId, organization);

                account.setOrganizationCount(
                                Math.toIntExact(
                                                organizationRepository.countByAccountId(accountId)));

                accountRepository.save(account);

                return saved;
        }

        @Transactional
        public void deleteAccount(Long accountId) {

                var account = accountRepository
                                .findByIdForUpdate(accountId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "GCP account not found"));

                projectRepository.deleteByAccountId(accountId);

                organizationRepository.deleteByAccountId(accountId);

                accountRepository.delete(account);
        }

        private GcpOrganizationEntity upsert(
                        Long accountId,
                        JsonNode node) {

                String resourceName = node.path("name").asText("");

                if (!resourceName.matches("organizations/\\d+")) {

                        throw new IllegalStateException(
                                        "Invalid organization resource name");
                }

                String organizationId = resourceName.substring(
                                "organizations/".length());

                GcpOrganizationEntity entity = organizationRepository
                                .findByAccountIdAndOrganizationId(
                                                accountId,
                                                organizationId)
                                .orElseGet(GcpOrganizationEntity::new);

                entity.setAccountId(accountId);
                entity.setOrganizationId(organizationId);
                entity.setResourceName(resourceName);
                entity.setDisplayName(text(node, "displayName"));
                entity.setState(text(node, "state"));
                entity.setDirectoryCustomerId(
                                text(node, "directoryCustomerId"));
                entity.setEtag(text(node, "etag"));

                entity.setOrganizationCreatedAt(
                                timestamp(node, "createTime"));

                entity.setOrganizationUpdatedAt(
                                timestamp(node, "updateTime"));

                entity.setOrganizationDeletedAt(
                                timestamp(node, "deleteTime"));

                entity.setSyncedAt(now());

                entity.setOrganizationDetails(
                                objectMapper.convertValue(
                                                node,
                                                new TypeReference<Map<String, Object>>() {
                                                }));

                return organizationRepository.save(entity);
        }

        private GcpAccountEntity lockAccount(Long accountId) {

                return accountRepository.findByIdForUpdate(accountId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "GCP account not found"));
        }

        private String text(JsonNode node, String field) {

                JsonNode value = node.get(field);

                return value == null || value.isNull()
                                ? null
                                : value.asText();
        }

        private OffsetDateTime timestamp(
                        JsonNode node,
                        String field) {

                String value = text(node, field);

                return value == null || value.isBlank()
                                ? null
                                : OffsetDateTime.parse(value);
        }

        private OffsetDateTime now() {

                return OffsetDateTime.now(ZoneOffset.UTC);
        }
}