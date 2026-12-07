package com.kamalkavin96.backend.cloudflare.services;

import java.util.Map;
import java.util.Objects;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.cloudflare.dto.response.account.CloudflareAccountResponse;
import com.kamalkavin96.backend.cloudflare.dto.response.account.CloudflareAccountResponseDto;

import com.kamalkavin96.backend.cloudflare.entity.CloudflareAccountEntity;

import com.kamalkavin96.backend.cloudflare.mapper.CloudflareAccountMapper;

import com.kamalkavin96.backend.cloudflare.repository.CloudflareAccountRepository;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareWorkerRepository;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareTunnelRepository;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareZoneRepository;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareDnsRecordRepository;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareDomainRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
@RequiredArgsConstructor
public class CloudflareAccountPersistenceService {

        private final CloudflareAccountRepository cloudflareAccountRepository;

        private final CloudflareWorkerRepository cloudflareWorkerRepository;

        private final CloudflareTunnelRepository cloudflareTunnelRepository;

        private final CloudflareZoneRepository cloudflareZoneRepository;

        private final CloudflareDnsRecordRepository cloudflareDnsRecordRepository;

        private final CloudflareDomainRepository cloudflareDomainRepository;

        // ==================================================
        // CREATE ACCOUNT
        // ==================================================

        @Transactional
        public CloudflareAccountResponse createAccount(
                        CloudflareAccountResponseDto account,
                        Map<String, Object> accountDetails,
                        String apiToken) {

                if (cloudflareAccountRepository.existsByAccountId(
                                account.id())) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Cloudflare account already registered");
                }

                CloudflareAccountEntity entity = CloudflareAccountMapper.toEntity(
                                account,
                                accountDetails);

                entity.setApiToken(apiToken);

                return CloudflareAccountMapper.toResponse(

                                cloudflareAccountRepository.save(entity));
        }

        // ==================================================
        // UPDATE ACCOUNT
        // ==================================================

        @Transactional
        public CloudflareAccountResponse updateAccount(
                        String accountId,
                        CloudflareAccountResponseDto account,
                        Map<String, Object> accountDetails,
                        String apiToken) {

                CloudflareAccountEntity entity = getAccountForUpdate(accountId);

                CloudflareAccountMapper.updateEntity(
                                entity,
                                account,
                                accountDetails);

                entity.setApiToken(apiToken);

                return CloudflareAccountMapper.toResponse(

                                cloudflareAccountRepository.save(entity));
        }

        // ==================================================
        // SYNC ACCOUNT
        // ==================================================

        @Transactional
        public CloudflareAccountResponse syncAccount(
                        String accountId,
                        CloudflareAccountResponseDto account,
                        Map<String, Object> accountDetails,
                        String expectedApiToken) {

                CloudflareAccountEntity entity = getAccountForUpdate(accountId);

                if (!Objects.equals(
                                entity.getApiToken(),
                                expectedApiToken)) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Account token changed during synchronization");
                }

                CloudflareAccountMapper.updateEntity(
                                entity,
                                account,
                                accountDetails);

                return CloudflareAccountMapper.toResponse(

                                cloudflareAccountRepository.save(entity));
        }

        // ==================================================
        // DELETE ACCOUNT
        // ==================================================

        @Transactional
        public void deleteAccount(String accountId) {

                CloudflareAccountEntity entity = getAccountForUpdate(accountId);

                long deletedDnsRecords = cloudflareDnsRecordRepository
                                .deleteByAccountId(accountId);

                long deletedWorkers = cloudflareWorkerRepository
                                .deleteByAccountId(accountId);

                long deletedTunnels = cloudflareTunnelRepository
                                .deleteByAccountId(accountId);

                long deletedZones = cloudflareZoneRepository
                                .deleteByAccountId(accountId);

                long deletedDomains = cloudflareDomainRepository
                                .deleteByAccountId(accountId);

                cloudflareAccountRepository.delete(entity);

                log.info(
                                "Cloudflare account deleted. "
                                                + "AccountId: {}, "
                                                + "Deleted DNS Records: {}, "
                                                + "Deleted Workers: {}, "
                                                + "Deleted Tunnels: {}, "
                                                + "Deleted Zones: {}"
                                                + "Deleted domain: {}",
                                accountId,
                                deletedDnsRecords,
                                deletedWorkers,
                                deletedTunnels,
                                deletedZones,
                                deletedDomains
                        );
        }
        // ==================================================
        // LOCK ACCOUNT
        // ==================================================

        private CloudflareAccountEntity getAccountForUpdate(
                        String accountId) {

                return cloudflareAccountRepository

                                .findByAccountIdForUpdate(accountId)

                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Cloudflare account not found: "
                                                                + accountId));
        }
}