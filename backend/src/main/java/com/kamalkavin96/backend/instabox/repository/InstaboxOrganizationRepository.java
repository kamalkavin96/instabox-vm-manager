package com.kamalkavin96.backend.instabox.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.kamalkavin96.backend.instabox.entity.InstaboxOrganizationEntity;

import jakarta.persistence.LockModeType;

public interface InstaboxOrganizationRepository
        extends JpaRepository<InstaboxOrganizationEntity, Long> {

    Optional<InstaboxOrganizationEntity> findByOrganizationId(
            String organizationId);

    List<InstaboxOrganizationEntity> findAllByOrganizationId(
            String organizationId);

    boolean existsByOrganizationId(
            String organizationId);

    long countByOrganizationId(
            String organizationId);

    // =====================================================
    // ORGANIZATION-LEVEL DATABASE LOCK
    // =====================================================

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT o
            FROM InstaboxOrganizationEntity o
            WHERE o.organizationId = :organizationId
            """)
    Optional<InstaboxOrganizationEntity> findByOrganizationIdForUpdate(
            @Param("organizationId") String organizationId);
}