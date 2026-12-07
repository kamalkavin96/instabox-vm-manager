package com.kamalkavin96.backend.cloudflare.services;

import com.kamalkavin96.backend.cloudflare.entity.CloudflareAccountEntity;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareDomainEntity;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareAccountRepository;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareDomainRepository;
import com.kamalkavin96.backend.cloudflare.mapper.CloudflareDomainMapper;
import com.kamalkavin96.backend.cloudflare.dto.response.domain.CloudflareDomainResponse;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@Service
@RequiredArgsConstructor
public class CloudflareDomainPersistenceService {

    private final CloudflareDomainRepository domainRepository;

    private final CloudflareAccountRepository accountRepository;

    @Transactional
    public CloudflareDomainResponse upsertDomain(
            CloudflareDomainEntity entity,
            String expectedApiToken
    ) {

        validateAccount(
                entity.getAccountId(),
                expectedApiToken
        );

        domainRepository
                .findByAccountIdAndDomainName(
                        entity.getAccountId(),
                        entity.getDomainName()
                )
                .ifPresent(existing ->
                        entity.setId(existing.getId())
                );

        return CloudflareDomainMapper.toResponse(
                domainRepository.save(entity)
        );
    }

    @Transactional
    public List<CloudflareDomainResponse> reconcileDomains(
            String accountId,
            String expectedApiToken,
            List<CloudflareDomainEntity> domains
    ) {

        validateAccount(accountId, expectedApiToken);

        Map<String, CloudflareDomainEntity> existingMap =
                new HashMap<>();

        domainRepository
                .findByAccountIdOrderByDomainNameAsc(accountId)
                .forEach(domain ->
                        existingMap.put(
                                domain.getDomainName(),
                                domain
                        )
                );

        Set<String> incomingNames = new HashSet<>();

        for (CloudflareDomainEntity domain : domains) {

            if (!accountId.equals(domain.getAccountId())
                    || !incomingNames.add(domain.getDomainName())) {

                throw new IllegalArgumentException(
                        "Invalid domain inventory"
                );
            }

            CloudflareDomainEntity existing =
                    existingMap.get(domain.getDomainName());

            if (existing != null) {
                domain.setId(existing.getId());
            }
        }

        domainRepository.saveAll(domains);

        // Do not automatically remove missing registrations.

        return CloudflareDomainMapper.toResponseList(

                domainRepository
                        .findByAccountIdOrderByDomainNameAsc(
                                accountId
                        )
        );
    }

    @Transactional
    public void deleteLocalDomain(
            String accountId,
            String domainName
    ) {

        accountRepository.findByAccountIdForUpdate(accountId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Cloudflare account not found"
                        )
                );

        domainRepository.deleteByAccountIdAndDomainName(
                accountId,
                domainName
        );
    }

    private void validateAccount(
            String accountId,
            String expectedApiToken
    ) {

        CloudflareAccountEntity account =
                accountRepository
                        .findByAccountIdForUpdate(accountId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Cloudflare account not found"
                                )
                        );

        if (!Objects.equals(
                account.getApiToken(),
                expectedApiToken
        )) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Account credentials changed. Retry sync."
            );
        }
    }
}