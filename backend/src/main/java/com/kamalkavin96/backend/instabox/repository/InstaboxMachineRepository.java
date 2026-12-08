package com.kamalkavin96.backend.instabox.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.kamalkavin96.backend.instabox.entity.InstaboxMachineEntity;
import com.kamalkavin96.backend.instabox.enums.InstaboxRecreationStatus;

import jakarta.persistence.LockModeType;

public interface InstaboxMachineRepository
        extends JpaRepository<InstaboxMachineEntity, Long> {

    // =====================================================
    // EXISTING QUERIES
    // =====================================================

    Optional<InstaboxMachineEntity> findByMachineId(
            String machineId);

    List<InstaboxMachineEntity> findByOrganizationId(
            String organizationId);

    long deleteByOrganizationId(
            String organizationId);

    long deleteByMachineId(
            String machineId);

    // =====================================================
    // RECREATION QUERIES
    // =====================================================

    Optional<InstaboxMachineEntity> findByActiveJobId(
            String activeJobId);

    Optional<InstaboxMachineEntity> findByReplacementMachineId(
            String replacementMachineId);

    List<InstaboxMachineEntity> findByRecreationStatus(
            InstaboxRecreationStatus recreationStatus);

    List<InstaboxMachineEntity> findByOrganizationIdAndActiveJobIdIsNotNull(
            String organizationId);

    boolean existsByOrganizationIdAndActiveJobIdIsNotNull(
            String organizationId);

    boolean existsByReplacementMachineId(
            String replacementMachineId);

    boolean existsByActiveJobId(
            String activeJobId);

    boolean existsByMachineId(
            String machineId);

    boolean existsByOrganizationIdAndPreviousMachineId(
            String organizationId,
            String previousMachineId);

    // =====================================================
    // LOCK BY INTERNAL DATABASE ID
    // =====================================================

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT m
            FROM InstaboxMachineEntity m
            WHERE m.id = :id
            """)
    Optional<InstaboxMachineEntity> findByIdForUpdate(
            @Param("id") Long id);

    // =====================================================
    // LOCK BY PROVIDER MACHINE ID
    // =====================================================

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT m
            FROM InstaboxMachineEntity m
            WHERE m.machineId = :machineId
            """)
    Optional<InstaboxMachineEntity> findByMachineIdForUpdate(
            @Param("machineId") String machineId);
}