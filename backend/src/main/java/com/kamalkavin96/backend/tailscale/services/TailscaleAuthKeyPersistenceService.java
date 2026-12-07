package com.kamalkavin96.backend.tailscale.services;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.tailscale.entity.TailscaleAuthKeyEntity;
import com.kamalkavin96.backend.tailscale.repository.TailscaleAccountRepository;
import com.kamalkavin96.backend.tailscale.repository.TailscaleAuthKeyRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TailscaleAuthKeyPersistenceService {

    private final TailscaleAuthKeyRepository repository;

    private final TailscaleAccountRepository accountRepository;

    @Transactional
    public TailscaleAuthKeyEntity upsert(
            TailscaleAuthKeyEntity entity) {

        lockAccount(entity.getAccountId());

        return saveKey(entity);
    }

    @Transactional
    public int saveAll(
            Long accountId,
            List<TailscaleAuthKeyEntity> keys,
            Set<String> listedKeyIds) {

        lockAccount(accountId);

        for (TailscaleAuthKeyEntity key : keys) {

            if (!accountId.equals(key.getAccountId())) {

                throw new IllegalArgumentException(
                    "Auth key account mismatch"
                );
            }

            saveKey(key);
        }

        repository
            .findByAccountIdOrderByKeyCreatedAtDesc(accountId)

            .stream()

            .filter(key ->
                "AVAILABLE".equals(key.getStatus())
            )

            .filter(key ->
                !listedKeyIds.contains(key.getKeyId())
            )

            .forEach(key -> {

                key.setStatus("NOT_LISTED");

                key.setSyncedAt(
                    OffsetDateTime.now(ZoneOffset.UTC)
                );
            });

        return keys.size();
    }

    @Transactional
    public void markRevoked(
            Long accountId,
            String keyId) {

        lockAccount(accountId);

        TailscaleAuthKeyEntity entity = repository

            .findByAccountIdAndKeyId(accountId, keyId)

            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Auth key not found"
                )
            );

        entity.setStatus("REVOKED");

        entity.setRevokedAt(
            OffsetDateTime.now(ZoneOffset.UTC)
        );

        entity.setSyncedAt(
            OffsetDateTime.now(ZoneOffset.UTC)
        );
    }

    private TailscaleAuthKeyEntity saveKey(
            TailscaleAuthKeyEntity entity) {

        repository.findByAccountIdAndKeyId(

            entity.getAccountId(),

            entity.getKeyId()

        ).ifPresent(existing -> {

            entity.setId(existing.getId());

            if ("REVOKED".equals(existing.getStatus())) {

                entity.setStatus("REVOKED");

                entity.setRevokedAt(
                    existing.getRevokedAt()
                );
            }
        });

        return repository.save(entity);
    }

    private void lockAccount(Long accountId) {

        accountRepository.findByIdForUpdate(accountId)

            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Tailscale account not found"
                )
            );
    }
}