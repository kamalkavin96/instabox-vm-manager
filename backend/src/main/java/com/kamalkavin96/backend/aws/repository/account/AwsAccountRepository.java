package com.kamalkavin96.backend.aws.repository.account;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.kamalkavin96.backend.aws.entity.account.AwsAccountEntity;
import com.kamalkavin96.backend.aws.enums.AwsAuthenticationType;

import jakarta.persistence.LockModeType;

public interface AwsAccountRepository
        extends JpaRepository<AwsAccountEntity, Long> {

    Optional<AwsAccountEntity> findByAccountNumber(
        String accountNumber
    );

    boolean existsByAccountNumber(
        String accountNumber
    );

    List<AwsAccountEntity> findAllByOrderByAccountNameAsc();

    List<AwsAccountEntity> findByCredentialsVerified(
        boolean verified
    );

    List<AwsAccountEntity> findByAuthenticationType(
        AwsAuthenticationType authenticationType
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT a
        FROM AwsAccountEntity a
        WHERE a.id = :id
    """)
    Optional<AwsAccountEntity> findByIdForUpdate(
        @Param("id") Long id
    );
}