package com.kamalkavin96.backend.instabox.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.instabox.entity.InstaboxMachineEntity;

public interface  InstaboxMachineRepository extends JpaRepository<InstaboxMachineEntity, Long>{

    Optional<InstaboxMachineEntity> findByMachineId(String machineId);

    List<InstaboxMachineEntity> findByOrganizationId(String organizationId);

    @Transactional
    long deleteByOrganizationId(String organizationId);

    long countByOrganizationId(String organizationId);

    

}
