package com.kamalkavin96.backend.instabox.repository;

import com.kamalkavin96.backend.instabox.entity.InstaBoxSftpConfigEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface InstaBoxSftpConfigRepository extends JpaRepository<InstaBoxSftpConfigEntity, Long> {
    Optional<InstaBoxSftpConfigEntity> findByMachineId(String machineId);
}
