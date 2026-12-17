package com.kamalkavin96.backend.mongodb.atlas.account.repository;

import com.kamalkavin96.backend.mongodb.atlas.account.entity.AtlasAccountEntity;

import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasAccountStatus;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasAuthType;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface AtlasAccountRepository extends

        JpaRepository<AtlasAccountEntity, UUID>,

        JpaSpecificationExecutor<AtlasAccountEntity> {

    // Account Lookup

    Optional<AtlasAccountEntity> findByPublicKey(
            String publicKey);

    Optional<AtlasAccountEntity> findByClientId(
            String clientId);

    // Duplicate Credential Validation

    boolean existsByPublicKey(
            String publicKey);

    boolean existsByClientId(
            String clientId);

    boolean existsByPublicKeyAndIdNot(
            String publicKey,
            UUID id);

    boolean existsByClientIdAndIdNot(
            String clientId,
            UUID id);

    // Authentication Type

    List<AtlasAccountEntity> findAllByAuthType(
            AtlasAuthType authType);

    // Account Status

    List<AtlasAccountEntity> findAllByStatus(
            AtlasAccountStatus status);

    long countByStatus(
            AtlasAccountStatus status);

    // Synchronization Status

    List<AtlasAccountEntity> findAllBySyncStatus(
            AtlasSyncStatus syncStatus);

    long countBySyncStatus(
            AtlasSyncStatus syncStatus);

    // Enabled Accounts

    List<AtlasAccountEntity> findAllByEnabledTrue();

    List<AtlasAccountEntity> findAllByEnabledFalse();

    long countByEnabledTrue();

    long countByEnabledFalse();

    // Enabled Accounts By Status

    List<AtlasAccountEntity> findAllByEnabledTrueAndStatus(
            AtlasAccountStatus status);

    // Authentication Type Statistics

    long countByAuthType(
            AtlasAuthType authType);
}