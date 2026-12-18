package com.kamalkavin96.backend.gcp.repository.organization;

import com.kamalkavin96.backend.gcp.entity.organization.GcpAccountEntity;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface GcpAccountRepository extends JpaRepository<GcpAccountEntity, Long> {
    Optional<GcpAccountEntity> findByClientEmail(String clientEmail);

    boolean existsByClientEmail(String clientEmail);

    List<GcpAccountEntity> findAllByOrderByAccountNameAsc();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query(
            """
            SELECT a FROM GcpAccountEntity a
            WHERE a.id = :accountId
            """)
    Optional<GcpAccountEntity> findByIdForUpdate(
            @Param("accountId")
            Long accountId
    );
}
