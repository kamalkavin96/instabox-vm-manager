package com.kamalkavin96.backend.aiven.service.account;

import com.kamalkavin96.backend.aiven.dto.client.account.response.AivenAccountDto;

import com.kamalkavin96.backend.aiven.entity.account.AivenAccountEntity;
import com.kamalkavin96.backend.aiven.entity.account.AivenAccountAccessEntity;
import com.kamalkavin96.backend.aiven.entity.credential.AivenCredentialEntity;

import com.kamalkavin96.backend.aiven.mapper.account.AivenAccountMapper;

import com.kamalkavin96.backend.aiven.repository.account.AivenAccountRepository;
import com.kamalkavin96.backend.aiven.repository.account.AivenAccountAccessRepository;
import com.kamalkavin96.backend.aiven.repository.credential.AivenCredentialRepository;
import com.kamalkavin96.backend.aiven.dto.api.account.response.AivenAccountAccessResponse;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AivenAccountPersistenceService {

        private final AivenAccountRepository accountRepository;

        private final AivenAccountAccessRepository accessRepository;

        private final AivenCredentialRepository credentialRepository;

        private final AivenAccountMapper accountMapper;

        @Transactional(readOnly = true)
        public List<AivenAccountEntity> findAll() {

                return accountRepository
                                .findAllByOrderByAccountNameAsc();
        }

        @Transactional(readOnly = true)
        public AivenAccountEntity findByAccountId(
                        String accountId) {

                return accountRepository.findByAccountId(accountId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Aiven account not found"));
        }

        @Transactional(readOnly = true)
        public List<AivenAccountEntity> findByCredentialId(
                        Long credentialId) {

                return accessRepository
                                .findAccessibleAccounts(credentialId)
                                .stream()
                                .map(AivenAccountAccessEntity::getAccount)
                                .toList();
        }

        @Transactional(readOnly = true)
        public List<AivenAccountEntity> findByOrganizationId(
                        String organizationId) {

                return accountRepository
                                .findByOrganizationId(organizationId);
        }

        @Transactional(readOnly = true)
        public boolean hasAccess(
                        Long credentialId,
                        String accountId) {

                return accessRepository
                                .existsByCredential_IdAndAccount_AccountIdAndAccessibleTrue(
                                                credentialId,
                                                accountId);
        }

        @Transactional
        public AivenAccountEntity saveAccount(
                        Long credentialId,
                        Long expectedVersion,
                        AivenAccountDto dto) {

                validateAccount(dto);

                AivenCredentialEntity credential = findCredential(credentialId, expectedVersion);

                Instant now = Instant.now();

                AivenAccountEntity account = accountRepository
                                .findByAccountId(dto.accountId())
                                .orElseGet(AivenAccountEntity::new);

                accountMapper.updateAccount(dto, account, now);

                account = accountRepository.save(account);

                AivenAccountAccessEntity access = accessRepository
                                .findAccountAccess(
                                                credentialId,
                                                dto.accountId())
                                .orElseGet(AivenAccountAccessEntity::new);

                access.setCredential(credential);

                access.setAccount(account);

                accountMapper.updateAccess(dto, access, now);

                accessRepository.save(access);

                return account;
        }

        @Transactional
        public List<AivenAccountEntity> syncAccounts(
                        Long credentialId,
                        Long expectedVersion,
                        List<AivenAccountDto> accounts) {

                validateAccounts(accounts);

                AivenCredentialEntity credential = findCredential(credentialId, expectedVersion);

                Instant now = Instant.now();

                log.info(
                                "Synchronizing {} Aiven accounts for credential {}",
                                accounts.size(),
                                credentialId);

                Set<String> accountIds = accounts.stream()
                                .map(AivenAccountDto::accountId)
                                .collect(Collectors.toSet());

                Map<String, AivenAccountEntity> existingAccounts = accountIds.isEmpty()
                                ? new HashMap<>()
                                : accountRepository
                                                .findByAccountIdIn(accountIds)
                                                .stream()
                                                .collect(Collectors.toMap(
                                                                AivenAccountEntity::getAccountId,
                                                                Function.identity()));

                Map<String, AivenAccountAccessEntity> existingAccess = accessRepository
                                .findAllByCredentialId(credentialId)
                                .stream()
                                .collect(Collectors.toMap(
                                                access -> access.getAccount()
                                                                .getAccountId(),
                                                Function.identity()));

                List<AivenAccountEntity> accountsToSave = new ArrayList<>();

                for (AivenAccountDto dto : accounts) {

                        AivenAccountEntity account = existingAccounts.get(dto.accountId());

                        if (account == null) {
                                account = new AivenAccountEntity();
                        }

                        accountMapper.updateAccount(
                                        dto,
                                        account,
                                        now);

                        accountsToSave.add(account);
                }

                List<AivenAccountEntity> savedAccounts = accountRepository.saveAll(accountsToSave);

                Map<String, AivenAccountEntity> savedAccountMap = savedAccounts.stream()
                                .collect(Collectors.toMap(
                                                AivenAccountEntity::getAccountId,
                                                Function.identity()));

                List<AivenAccountAccessEntity> accessToSave = new ArrayList<>();

                for (AivenAccountDto dto : accounts) {

                        AivenAccountAccessEntity access = existingAccess.remove(dto.accountId());

                        if (access == null) {
                                access = new AivenAccountAccessEntity();
                        }

                        access.setCredential(credential);

                        access.setAccount(
                                        savedAccountMap.get(dto.accountId()));

                        accountMapper.updateAccess(
                                        dto,
                                        access,
                                        now);

                        accessToSave.add(access);
                }

                existingAccess.values().forEach(access -> {

                        access.setAccessible(false);

                        access.setSyncedAt(now);

                        accessToSave.add(access);
                });

                accessRepository.saveAll(accessToSave);

                credential.setLastSyncedAt(now);

                log.info(
                                "Aiven account synchronization prepared for credential {}",
                                credentialId);

                return savedAccounts;
        }

        @Transactional
        public void markAccountInaccessible(
                        Long credentialId,
                        String accountId) {

                accessRepository.findAccountAccess(
                                credentialId,
                                accountId).ifPresent(access -> {

                                        access.setAccessible(false);

                                        access.setSyncedAt(Instant.now());
                                });
        }

        @Transactional
        public void deleteAccount(
                        Long credentialId,
                        Long expectedVersion,
                        String accountId) {

                findCredential(
                                credentialId,
                                expectedVersion);

                accountRepository.findByAccountId(accountId)
                                .ifPresent(accountRepository::delete);
        }

        private AivenCredentialEntity findCredential(
                        Long credentialId,
                        Long expectedVersion) {

                AivenCredentialEntity credential = credentialRepository.findByIdForUpdate(credentialId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Aiven credential not found"));

                if (!Objects.equals(
                                credential.getVersion(),
                                expectedVersion)) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Aiven credential changed during the operation");
                }

                if (!credential.isEnabled()) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Aiven credential is disabled");
                }

                if (credential.getExpiresAt() != null &&
                                !credential.getExpiresAt().isAfter(Instant.now())) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Aiven credential has expired");
                }

                return credential;
        }

        private void validateAccount(AivenAccountDto account) {

                if (account == null ||
                                account.accountId() == null ||
                                account.accountId().isBlank() ||
                                account.accountName() == null ||
                                account.accountName().isBlank()) {

                        throw new IllegalArgumentException(
                                        "Invalid Aiven account data");
                }
        }

        private void validateAccounts(
                        List<AivenAccountDto> accounts) {

                if (accounts == null) {

                        throw new IllegalArgumentException(
                                        "Aiven account list cannot be null");
                }

                Set<String> accountIds = new HashSet<>();

                for (AivenAccountDto account : accounts) {

                        validateAccount(account);

                        if (!accountIds.add(account.accountId())) {

                                throw new IllegalArgumentException(
                                                "Duplicate account in Aiven response");
                        }
                }
        }

        @Transactional(readOnly = true)
        public List<AivenAccountAccessResponse> getAccountAccessDetails(
                        String accountId) {

                if (!accountRepository.existsByAccountId(accountId)) {

                        throw new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Aiven account not found");
                }

                return accessRepository
                                .findAccountAccessDetails(accountId)
                                .stream()
                                .map(AivenAccountAccessResponse::from)
                                .toList();
        }
}