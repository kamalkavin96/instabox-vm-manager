package com.kamalkavin96.backend.aiven.repository.account;

import com.kamalkavin96.backend.aiven.entity.account.AivenAccountAccessEntity;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AivenAccountAccessRepository
                extends JpaRepository<AivenAccountAccessEntity, Long> {

        @Query("""
                        SELECT access
                        FROM AivenAccountAccessEntity access
                        JOIN FETCH access.account
                        WHERE access.credential.id = :credentialId
                        """)
        List<AivenAccountAccessEntity> findAllByCredentialId(
                        @Param("credentialId") Long credentialId);

        @Query("""
                        SELECT access
                        FROM AivenAccountAccessEntity access
                        JOIN FETCH access.account
                        WHERE access.credential.id = :credentialId
                          AND access.accessible = true
                        ORDER BY access.account.accountName
                        """)
        List<AivenAccountAccessEntity> findAccessibleAccounts(
                        @Param("credentialId") Long credentialId);

        @Query("""
                        SELECT access
                        FROM AivenAccountAccessEntity access
                        JOIN FETCH access.account
                        WHERE access.credential.id = :credentialId
                          AND access.account.accountId = :accountId
                        """)
        Optional<AivenAccountAccessEntity> findAccountAccess(
                        @Param("credentialId") Long credentialId,
                        @Param("accountId") String accountId);

        List<AivenAccountAccessEntity> findByAccount_AccountId(
                        String accountId);

        boolean existsByCredential_IdAndAccount_AccountIdAndAccessibleTrue(
                        Long credentialId,
                        String accountId);

        @Query("""
                        SELECT access
                        FROM AivenAccountAccessEntity access
                        JOIN FETCH access.credential
                        JOIN FETCH access.account
                        WHERE access.account.accountId = :accountId
                        ORDER BY access.credential.name
                        """)
        List<AivenAccountAccessEntity> findAccountAccessDetails(
                        @Param("accountId") String accountId);
}