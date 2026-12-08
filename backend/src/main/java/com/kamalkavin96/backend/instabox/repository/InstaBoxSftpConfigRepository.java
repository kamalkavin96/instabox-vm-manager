package com.kamalkavin96.backend.instabox.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.kamalkavin96.backend.instabox.entity.InstaBoxSftpConfigEntity;

public interface InstaBoxSftpConfigRepository
        extends JpaRepository<InstaBoxSftpConfigEntity, Long> {

    Optional<InstaBoxSftpConfigEntity> findByMachineId(
            String machineId);

    boolean existsByMachineId(
            String machineId);

    long deleteByMachineId(
            String machineId);
}