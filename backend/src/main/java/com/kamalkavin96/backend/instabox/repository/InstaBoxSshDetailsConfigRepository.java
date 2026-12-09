package com.kamalkavin96.backend.instabox.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.instabox.entity.InstaBoxSshDetailsConfigEntity;

public interface InstaBoxSshDetailsConfigRepository
        extends JpaRepository<InstaBoxSshDetailsConfigEntity, Long> {

    @Transactional
    Long deleteByTokenId(String tokenId);

    Optional<InstaBoxSshDetailsConfigEntity> findByToken(String token);

    Optional<InstaBoxSshDetailsConfigEntity> findByTokenId(String tokenId);

    Optional<InstaBoxSshDetailsConfigEntity> findByMachineId(String machineId);

    boolean existsByTokenId(String tokenId);

    boolean existsByMachineId(String machineId);

    Optional<InstaBoxSshDetailsConfigEntity> findByMachineIdAndRevokedFalse(String machineId);

    List<InstaBoxSshDetailsConfigEntity> findAllByMachineId(String machineId);

    boolean existsByMachineIdAndRevokedFalse(String machineId);
}