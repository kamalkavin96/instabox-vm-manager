package com.kamalkavin96.backend.aiven.repository.credential;

import com.kamalkavin96.backend.aiven.entity.credential.AivenCredentialEntity;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AivenCredentialRepository
                extends JpaRepository<AivenCredentialEntity, Long> {

        boolean existsByTokenFingerprint(
                        String tokenFingerprint);

        boolean existsByTokenFingerprintAndIdNot(
                        String tokenFingerprint,
                        Long id);

        List<AivenCredentialEntity> findAllByOrderByCreatedAtDesc();

        List<AivenCredentialEntity> findByEnabledTrue();

        @Lock(LockModeType.PESSIMISTIC_WRITE)
        @Query("""
                        SELECT credential
                        FROM AivenCredentialEntity credential
                        WHERE credential.id = :id
                        """)
        Optional<AivenCredentialEntity> findByIdForUpdate(
                        @Param("id") Long id);
}