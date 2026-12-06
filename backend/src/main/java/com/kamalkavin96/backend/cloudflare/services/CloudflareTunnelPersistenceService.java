package com.kamalkavin96.backend.cloudflare.services;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.cloudflare.entity.CloudflareAccountEntity;
import com.kamalkavin96.backend.cloudflare.entity.CloudflareTunnelEntity;
import com.kamalkavin96.backend.cloudflare.dto.response.tunnel.CloudflareTunnelResponse;
import com.kamalkavin96.backend.cloudflare.mapper.CloudflareTunnelMapper;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareAccountRepository;
import com.kamalkavin96.backend.cloudflare.repository.CloudflareTunnelRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
@RequiredArgsConstructor
public class CloudflareTunnelPersistenceService {

    private final CloudflareAccountRepository
            cloudflareAccountRepository;

    private final CloudflareTunnelRepository
            cloudflareTunnelRepository;

    // ==================================================
    // INSERT OR UPDATE TUNNEL
    // ==================================================

    @Transactional
    public CloudflareTunnelResponse upsertTunnel(
            CloudflareTunnelEntity entity,
            String expectedApiToken) {

        lockAccount(
                entity.getAccountId(),
                expectedApiToken
        );

        cloudflareTunnelRepository

                .findByAccountIdAndTunnelId(
                        entity.getAccountId(),
                        entity.getTunnelId()
                )

                .ifPresent(existing ->
                        entity.setId(existing.getId()));

        return CloudflareTunnelMapper.toResponse(

                cloudflareTunnelRepository.save(entity)
        );
    }

    // ==================================================
    // SYNCHRONIZE COMPLETE INVENTORY
    // ==================================================

    @Transactional
    public List<CloudflareTunnelResponse> reconcileTunnels(
            String accountId,
            List<CloudflareTunnelEntity> sourceTunnels,
            String expectedApiToken,
            boolean removeMissing) {

        lockAccount(accountId, expectedApiToken);

        if (sourceTunnels == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid Cloudflare Tunnel inventory"
            );
        }

        List<CloudflareTunnelEntity> existingTunnels =
                cloudflareTunnelRepository.findByAccountId(
                        accountId
                );

        Map<String, CloudflareTunnelEntity> existingMap =
                new HashMap<>();

        for (CloudflareTunnelEntity tunnel : existingTunnels) {

            existingMap.put(
                    tunnel.getTunnelId(),
                    tunnel
            );
        }

        Set<String> sourceIds = new HashSet<>();

        List<CloudflareTunnelEntity> tunnelsToSave =
                new ArrayList<>();

        int inserted = 0;

        int updated = 0;

        for (CloudflareTunnelEntity source : sourceTunnels) {

            if (source == null
                    || !accountId.equals(source.getAccountId())
                    || source.getTunnelId() == null
                    || source.getTunnelId().isBlank()
                    || source.getTunnelDeletedAt() != null
                    || !sourceIds.add(source.getTunnelId())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Invalid or duplicate tunnel inventory item"
                );
            }

            CloudflareTunnelEntity existing =
                    existingMap.get(source.getTunnelId());

            if (existing != null) {

                source.setId(existing.getId());

                updated++;

            } else {

                inserted++;
            }

            tunnelsToSave.add(source);
        }

        List<CloudflareTunnelEntity> deletedTunnels =
                removeMissing

                        ? existingTunnels.stream()

                                .filter(tunnel ->
                                        !sourceIds.contains(
                                                tunnel.getTunnelId()
                                        ))

                                .toList()

                        : List.of();

        cloudflareTunnelRepository.saveAll(
                tunnelsToSave
        );

        if (!deletedTunnels.isEmpty()) {

            cloudflareTunnelRepository.deleteAll(
                    deletedTunnels
            );
        }

        log.info(
                "Cloudflare Tunnels synchronized. "
                        + "AccountId: {}, "
                        + "Inserted: {}, Updated: {}, Deleted: {}",
                accountId,
                inserted,
                updated,
                deletedTunnels.size()
        );

        return CloudflareTunnelMapper.toResponseList(

                cloudflareTunnelRepository
                        .findByAccountIdOrderByNameAsc(accountId)
        );
    }

    // ==================================================
    // DELETE LOCAL TUNNEL
    // ==================================================

    @Transactional
    public void deleteTunnel(
            String accountId,
            String tunnelId,
            String expectedApiToken) {

        lockAccount(accountId, expectedApiToken);

        long deleted =
                cloudflareTunnelRepository
                        .deleteByAccountIdAndTunnelId(
                                accountId,
                                tunnelId
                        );

        log.info(
                "Local tunnel deletion. "
                        + "AccountId: {}, TunnelId: {}, Deleted: {}",
                accountId,
                tunnelId,
                deleted
        );
    }

    // ==================================================
    // ACCOUNT LOCK
    // ==================================================

    private CloudflareAccountEntity lockAccount(
            String accountId,
            String expectedApiToken) {

        CloudflareAccountEntity account =
                cloudflareAccountRepository

                        .findByAccountIdForUpdate(accountId)

                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Cloudflare account not found: "
                                                + accountId
                                ));

        if (!Objects.equals(
                account.getApiToken(),
                expectedApiToken)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cloudflare account token changed during operation"
            );
        }

        return account;
    }
}