package com.kamalkavin96.schedular.instabox.repository;

import com.kamalkavin96.schedular.instabox.entity.InstaboxMachineEntity;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

public interface InstaboxMachineRepository extends JpaRepository<InstaboxMachineEntity, Long> {
    Optional<InstaboxMachineEntity> findByMachineId(String machineId);

    // Serializes port mutations and inventory reconciliation for the same machine.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from InstaboxMachineEntity m where m.machineId = :machineId")
    Optional<InstaboxMachineEntity> findForPortUpdate(@Param("machineId") String machineId);

    List<InstaboxMachineEntity> findByOrganizationId(String organizationId);

    @Transactional
    long deleteByOrganizationId(String organizationId);

    long countByOrganizationId(String organizationId);
}
