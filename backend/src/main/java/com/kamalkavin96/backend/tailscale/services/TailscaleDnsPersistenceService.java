package com.kamalkavin96.backend.tailscale.services;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.tailscale.entity.TailscaleDnsEntity;
import com.kamalkavin96.backend.tailscale.repository.TailscaleAccountRepository;
import com.kamalkavin96.backend.tailscale.repository.TailscaleDnsRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TailscaleDnsPersistenceService {

    private final TailscaleDnsRepository repository;

    private final TailscaleAccountRepository accountRepository;

    @Transactional
    public TailscaleDnsEntity upsert(
            TailscaleDnsEntity incoming) {

        accountRepository

            .findByIdForUpdate(incoming.getAccountId())

            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Tailscale account not found"
                )
            );

        OffsetDateTime now =
            OffsetDateTime.now(ZoneOffset.UTC);

        TailscaleDnsEntity entity = repository

            .findByAccountId(incoming.getAccountId())

            .orElseGet(() -> {

                TailscaleDnsEntity created =
                    new TailscaleDnsEntity();

                created.setAccountId(
                    incoming.getAccountId()
                );

                created.setCreatedAt(now);

                return created;
            });

        entity.setTailnet(
            incoming.getTailnet()
        );

        entity.setMagicDnsEnabled(
            incoming.getMagicDnsEnabled()
        );

        entity.setNameservers(
            incoming.getNameservers()
        );

        entity.setSearchPaths(
            incoming.getSearchPaths()
        );

        entity.setSplitDns(
            incoming.getSplitDns()
        );

        entity.setPreferences(
            incoming.getPreferences()
        );

        entity.setUpdatedAt(now);

        entity.setSyncedAt(
            incoming.getSyncedAt()
        );

        return repository.saveAndFlush(entity);
    }
}