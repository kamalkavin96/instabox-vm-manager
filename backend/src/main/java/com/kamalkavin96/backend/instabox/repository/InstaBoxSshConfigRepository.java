package com.kamalkavin96.backend.instabox.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.kamalkavin96.backend.instabox.entity.InstaBoxSshConfigEntity;

public interface InstaBoxSshConfigRepository
        extends JpaRepository<InstaBoxSshConfigEntity, Long> {

    Optional<InstaBoxSshConfigEntity> findByMachineId(
            String machineId);

    List<InstaBoxSshConfigEntity> findAllByMachineIdIn(
            Collection<String> machineIds);

    boolean existsByMachineId(
            String machineId);

    long deleteByMachineId(
            String machineId);
}